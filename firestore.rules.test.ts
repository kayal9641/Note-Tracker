// @ts-nocheck
import { assertFails, assertSucceeds, initializeTestEnvironment, RulesTestEnvironment } from "@firebase/rules-unit-testing";
import { setDoc, doc, getDoc, collection, getDocs, query, where } from "firebase/firestore";

/**
 * firestore.rules.test.ts
 * Verifies the 8 Pillars of Hardened Rules for SMMHSS Note tracker.
 */

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: "notebook-tracker-test",
    firestore: {
      host: "localhost",
      port: 8080,
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

afterAll(async () => {
  await testEnv.cleanup();
});

describe("SMMHSS Note tracker Security Rules", () => {
  const aliceId = "alice-123";
  const aliceAuth = { uid: aliceId, token: { email: "alice@school.edu", email_verified: true } };

  it("denies unauthenticated access to stocks", async () => {
    const unauthDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(unauthDb, "stocks/item1")));
  });

  it("allows verified users to read stocks", async () => {
    const authDb = testEnv.authenticatedContext(aliceId, aliceAuth).firestore();
    await assertSucceeds(getDocs(collection(authDb, "stocks")));
  });

  it("prevents malformed document IDs", async () => {
    const authDb = testEnv.authenticatedContext(aliceId, aliceAuth).firestore();
    const badId = "a".repeat(200); // Too long
    await assertFails(setDoc(doc(authDb, `stocks/${badId}`), {
      id: badId,
      type: "Ruled",
      page: 192,
      size: "L",
      quantity: 100
    }));
  });

  it("enforces strict schema on stock updates", async () => {
    const authDb = testEnv.authenticatedContext(aliceId, aliceAuth).firestore();
    const stockRef = doc(authDb, "stocks/Ruled_192_L");
    
    // Initial setup (bypass rules for setup if needed or just use auth context)
    await assertSucceeds(setDoc(stockRef, {
      id: "Ruled_192_L",
      type: "Ruled",
      page: 192,
      size: "L",
      quantity: 500
    }));

    // Attempt to inject ghost field
    await assertFails(setDoc(stockRef, {
      id: "Ruled_192_L",
      type: "Ruled",
      page: 192,
      size: "L",
      quantity: 450,
      extraField: "hack"
    }));
  });

  it("enforces backup immutability except for admins (if implemented)", async () => {
    const authDb = testEnv.authenticatedContext(aliceId, aliceAuth).firestore();
    const backupRef = doc(authDb, "backups/b1");
    
    await assertSucceeds(setDoc(backupRef, {
      timestamp: new Date().toISOString(),
      stock_snapshot: {},
      type: "original"
    }));

    // Backups should not be updateable or deletable by normal users
    await assertFails(setDoc(backupRef, { updated: true }, { merge: true }));
  });
});
