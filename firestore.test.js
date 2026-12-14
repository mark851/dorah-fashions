const { test, before, after, beforeEach } = require("node:test");
const fs = require("node:fs");
const {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} = require("@firebase/rules-unit-testing");

let testEnv;
const PROJECT_ID = process.env.GCP_PROJECT || "demo-no-project";
const ADMIN_UID = "admin_mark_01";
const ADMIN_EMAIL = "markniaras@gmail.com";
const CUSTOMER_UID = "cust_grace_01";
const OTHER_UID = "cust_brenda_02";

const [emulatorHost, emulatorPortStr] = (
  process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8085"
).split(":");
const emulatorPort = parseInt(emulatorPortStr, 10);

before(async () => {
  const rules = fs.readFileSync("./firestore.rules", "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules,
      host: emulatorHost,
      port: emulatorPort,
    },
  });
});

after(async () => {
  if (testEnv) {
    await testEnv.cleanup();
  }
});

beforeEach(async () => {
  if (testEnv) {
    await testEnv.clearFirestore();
  }
});

function adminContext() {
  return testEnv.authenticatedContext(ADMIN_UID, {
    email: ADMIN_EMAIL,
    email_verified: true,
  });
}

function spoofedAdminContext() {
  return testEnv.authenticatedContext("spoof_uid", {
    email: ADMIN_EMAIL,
    email_verified: false,
  });
}

test("Unauthenticated user: cannot read or write any collection", async () => {
  const unauthDb = testEnv.unauthenticatedContext().firestore();
  await assertFails(unauthDb.collection("products").where("published", "==", true).get());
  await assertFails(unauthDb.collection("orders").get());
  await assertFails(
    unauthDb.collection("reviews").doc("rev_unauth").set({
      customerName: "Anon",
      customerLocation: "Kampala",
      productName: "Bag Beads",
      rating: 5,
      comment: "Nice beads!",
      approved: false,
      authorId: "anon",
      createdAt: new Date(Date.now() - 1000),
      updatedAt: new Date(Date.now() - 1000),
    })
  );
});

test("Email spoofing with email_verified=false is rejected for admin writes", async () => {
  const spoofDb = spoofedAdminContext().firestore();
  const now = new Date(Date.now() - 2000);
  await assertFails(
    spoofDb.collection("products").doc("prod_spoof").set({
      name: "Spoof Beads",
      sku: "DF-SPOOF-1",
      category: "Bag Beads",
      price: 45000,
      stock: 10,
      description: "Spoofed admin product creation attempt",
      imageUrl: "drawable://img_hero_beads",
      colors: ["Gold"],
      sizes: ["8mm"],
      published: true,
      featured: false,
      authorId: "spoof_uid",
      createdAt: now,
      updatedAt: now,
    })
  );
});

test("Verified admin can create, update, and list products; customer can only list published products", async () => {
  const adminDb = adminContext().firestore();
  const custDb = testEnv.authenticatedContext(CUSTOMER_UID).firestore();
  const now = new Date(Date.now() - 5000);

  // Admin creates published and draft products
  await assertSucceeds(
    adminDb.collection("products").doc("df-bag-beads").set({
      name: "Luxe Bag Beads",
      sku: "DF-BAG-101",
      category: "Bag Beads",
      price: 45000,
      stock: 48,
      description: "High-shine round and faceted bag-making beads.",
      imageUrl: "drawable://img_hero_beads",
      colors: ["Champagne Gold", "Ivory Cream"],
      sizes: ["8mm (500g)", "10mm (500g)"],
      published: true,
      featured: true,
      authorId: ADMIN_UID,
      createdAt: now,
      updatedAt: now,
    })
  );

  await assertSucceeds(
    adminDb.collection("products").doc("df-draft-bead").set({
      name: "Draft Bead Pack",
      sku: "DF-DRF-102",
      category: "Crystal Beads",
      price: 85000,
      stock: 5,
      description: "Internal draft item not yet published.",
      imageUrl: "drawable://img_colorful_crystal_bag",
      colors: ["Emerald"],
      sizes: ["500g"],
      published: false,
      featured: false,
      authorId: ADMIN_UID,
      createdAt: now,
      updatedAt: now,
    })
  );

  // Admin partial update (quick price & stock)
  await assertSucceeds(
    adminDb.collection("products").doc("df-bag-beads").update({
      price: 50000,
      stock: 40,
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Shadow update with unexpected field rejected
  await assertFails(
    adminDb.collection("products").doc("df-bag-beads").update({
      price: 55000,
      ghostField: "hack",
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Customer filtered query succeeds
  await assertSucceeds(
    custDb.collection("products").where("published", "==", true).get()
  );

  // Customer unfiltered query fails
  await assertFails(custDb.collection("products").get());

  // Customer cannot create or delete products
  await assertFails(
    custDb.collection("products").doc("df-cust-prod").set({
      name: "Unauthorized",
      sku: "DF-UNAUTH-1",
      category: "Bag Beads",
      price: 1000,
      stock: 1,
      description: "Should be denied",
      imageUrl: "drawable://img_hero_beads",
      colors: ["Gold"],
      sizes: ["8mm"],
      published: true,
      featured: false,
      authorId: CUSTOMER_UID,
      createdAt: now,
      updatedAt: now,
    })
  );
  await assertFails(custDb.collection("products").doc("df-bag-beads").delete());
});

test("Orders: customer isolation, pending cancel, and admin fulfillment updates", async () => {
  const adminDb = adminContext().firestore();
  const custDb = testEnv.authenticatedContext(CUSTOMER_UID).firestore();
  const otherDb = testEnv.authenticatedContext(OTHER_UID).firestore();
  const now = new Date(Date.now() - 5000);

  await assertSucceeds(
    custDb.collection("orders").doc("order_1001").set({
      orderNumber: "DF-1001",
      customerId: CUSTOMER_UID,
      customerName: "Grace Namukasa",
      customerEmail: "grace@example.com",
      customerPhone: "+256775803896",
      deliveryLocation: "Kampala Central",
      shippingAddress: "Plot 12 Kampala Road",
      postalCode: "256",
      paymentMethod: "Mobile Money",
      itemsSummary: "1x Luxe Bag Beads [Champagne Gold / 8mm] @ UGX 45,000",
      itemCount: 1,
      subtotal: 45000,
      shippingFee: 10000,
      totalAmount: 55000,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    })
  );

  // Customer filtered query succeeds; unfiltered fails
  await assertSucceeds(
    custDb.collection("orders").where("customerId", "==", CUSTOMER_UID).get()
  );
  await assertFails(custDb.collection("orders").get());

  // Cross-user read & update denied
  await assertFails(otherDb.collection("orders").doc("order_1001").get());
  await assertFails(
    otherDb.collection("orders").doc("order_1001").update({
      status: "cancelled",
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Customer cannot escalate order status to delivered
  await assertFails(
    custDb.collection("orders").doc("order_1001").update({
      status: "delivered",
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Admin can update status to processing
  await assertSucceeds(
    adminDb.collection("orders").doc("order_1001").update({
      status: "processing",
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Customer cannot cancel an already processing order
  await assertFails(
    custDb.collection("orders").doc("order_1001").update({
      status: "cancelled",
      updatedAt: new Date(Date.now() - 500),
    })
  );
});

test("Reviews: customers submit unapproved reviews; admin approves", async () => {
  const adminDb = adminContext().firestore();
  const custDb = testEnv.authenticatedContext(CUSTOMER_UID).firestore();
  const now = new Date(Date.now() - 4000);

  // Customer cannot self-approve a review
  await assertFails(
    custDb.collection("reviews").doc("rev_self").set({
      customerName: "Grace",
      customerLocation: "Kampala",
      productName: "Luxe Bag Beads",
      rating: 5,
      comment: "Amazing pearl beads!",
      approved: true,
      authorId: CUSTOMER_UID,
      createdAt: now,
      updatedAt: now,
    })
  );

  // Customer submits unapproved review
  await assertSucceeds(
    custDb.collection("reviews").doc("rev_cust").set({
      customerName: "Grace",
      customerLocation: "Kampala",
      productName: "Luxe Bag Beads",
      rating: 5,
      comment: "Amazing pearl beads!",
      approved: false,
      authorId: CUSTOMER_UID,
      createdAt: now,
      updatedAt: now,
    })
  );

  // Admin approves review
  await assertSucceeds(
    adminDb.collection("reviews").doc("rev_cust").update({
      approved: true,
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Customer lists approved reviews
  await assertSucceeds(
    custDb.collection("reviews").where("approved", "==", true).get()
  );
});

test("Users and Admins: strict PII isolation and bootstrapped admin role management", async () => {
  const adminDb = adminContext().firestore();
  const custDb = testEnv.authenticatedContext(CUSTOMER_UID).firestore();
  const otherDb = testEnv.authenticatedContext(OTHER_UID).firestore();
  const now = new Date(Date.now() - 4000);

  // Customer creates their own user profile
  await assertSucceeds(
    custDb.collection("users").doc(CUSTOMER_UID).set({
      uid: CUSTOMER_UID,
      displayName: "Grace Namukasa",
      email: "grace@example.com",
      photoUrl: "https://example.com/grace.jpg",
      createdAt: now,
      updatedAt: now,
    })
  );

  // Customer updates own displayName without altering createdAt
  await assertSucceeds(
    custDb.collection("users").doc(CUSTOMER_UID).update({
      displayName: "Grace N.",
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Another user CANNOT read Grace's user profile or list all users
  await assertFails(otherDb.collection("users").doc(CUSTOMER_UID).get());
  await assertFails(otherDb.collection("users").get());

  // Customer CANNOT self-promote to /admins
  await assertFails(
    custDb.collection("admins").doc(CUSTOMER_UID).set({
      uid: CUSTOMER_UID,
      email: "grace@example.com",
      role: "admin",
      createdAt: now,
    })
  );

  // Bootstrapped admin CAN list all users and grant/revoke admin role
  await assertSucceeds(adminDb.collection("users").get());
  await assertSucceeds(
    adminDb.collection("admins").doc(CUSTOMER_UID).set({
      uid: CUSTOMER_UID,
      email: "grace@example.com",
      role: "admin",
      createdAt: now,
    })
  );
  await assertSucceeds(adminDb.collection("admins").get());
  await assertSucceeds(adminDb.collection("admins").doc(CUSTOMER_UID).delete());
});

test("MarzPay Payments: customer ownership, isolation, and admin reconciliation", async () => {
  const adminDb = adminContext().firestore();
  const custDb = testEnv.authenticatedContext(CUSTOMER_UID).firestore();
  const otherDb = testEnv.authenticatedContext(OTHER_UID).firestore();
  const now = new Date(Date.now() - 4000);
  const payRef = "c97fae8b-9b7f-4192-9f72-6f0859d33e67";

  // Customer initiates a payment record linked to their own UID
  await assertSucceeds(
    custDb.collection("payments").doc(payRef).set({
      reference: payRef,
      orderId: "ord_12345",
      orderNumber: "DF-1002",
      customerId: CUSTOMER_UID,
      phoneNumber: "+256775803896",
      provider: "mtn",
      amount: 55000,
      currency: "UGX",
      status: "processing",
      mode: "sandbox",
      statusMessage: "Collection initiated. Approve MTN MoMo prompt on your handset.",
      createdAt: now,
      updatedAt: now,
    })
  );

  // Customer lists own payments; another user cannot read or list
  await assertSucceeds(
    custDb.collection("payments").where("customerId", "==", CUSTOMER_UID).get()
  );
  await assertFails(otherDb.collection("payments").doc(payRef).get());
  await assertFails(otherDb.collection("payments").get());

  // Customer can update payment status via verification poll while amount remains immutable
  await assertSucceeds(
    custDb.collection("payments").doc(payRef).update({
      providerUuid: "4e7fb3fa-c13a-4b05-8acd-cf60ff68cb94",
      status: "completed",
      mode: "sandbox",
      statusMessage: "Payment completed successfully.",
      updatedAt: new Date(Date.now() - 1000),
    })
  );

  // Tampering with payment amount must fail
  await assertFails(
    custDb.collection("payments").doc(payRef).update({
      amount: 100,
      status: "completed",
      updatedAt: new Date(Date.now() - 500),
    })
  );

  // Bootstrapped admin can list all payments
  await assertSucceeds(adminDb.collection("payments").get());
});

