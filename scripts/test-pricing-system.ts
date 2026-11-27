import { roundOff, formatPrice } from "../src/lib/utils/productUtils";

function runTests() {
  console.log("=== Running Pricing & Round-Off Tests ===\n");
  let passed = 0;
  let failed = 0;

  function assertEqual(testName: string, actual: any, expected: any) {
    if (actual === expected) {
      console.log(`✅ PASS: ${testName} (Got: ${actual})`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName} (Expected: ${expected}, Got: ${actual})`);
      failed++;
    }
  }

  // 1. User's exact rule specifications:
  // <= 0.50 -> 0 (round down)
  assertEqual("10.49 rounds down to 10", roundOff(10.49), 10);
  assertEqual("10.50 rounds down to 10", roundOff(10.50), 10);
  assertEqual("2070.49 rounds down to 2070", roundOff(2070.49), 2070);
  assertEqual("2070.50 rounds down to 2070", roundOff(2070.50), 2070);
  assertEqual("0.50 rounds down to 0", roundOff(0.50), 0);

  // 0.51 - 0.99 -> 1 (round up)
  assertEqual("10.51 rounds up to 11", roundOff(10.51), 11);
  assertEqual("10.99 rounds up to 11", roundOff(10.99), 11);
  assertEqual("2070.51 rounds up to 2071", roundOff(2070.51), 2071);
  assertEqual("2070.55 rounds up to 2071 (user target)", roundOff(2070.55), 2071);
  assertEqual("0.51 rounds up to 1", roundOff(0.51), 1);

  // 2. formatPrice formatting tests
  assertEqual("formatPrice(2071) renders without decimals", formatPrice(2071), "2,071");
  assertEqual("formatPrice(roundOff(2070.55)) renders 2,071", formatPrice(roundOff(2070.55)), "2,071");
  assertEqual("formatPrice(2070.55) maintains 2 decimals for breakdown", formatPrice(2070.55), "2,070.55");

  // 3. Checkout scenario test
  const discountedTotal = 1754.70;
  const taxAmount = 315.85;
  const shippingCost = 0;
  const shiprocketCharges = 0;
  const rawFinalPayable = discountedTotal + taxAmount + shippingCost + shiprocketCharges;
  const finalPayable = roundOff(rawFinalPayable);

  assertEqual("Raw sum matches 2070.55", Math.round(rawFinalPayable * 100) / 100, 2070.55);
  assertEqual("Final Amount Payable rounds to 2071", finalPayable, 2071);
  assertEqual("Final Amount Payable display is ₹2,071", `₹${formatPrice(finalPayable)}`, "₹2,071");

  console.log(`\n=== Results: ${passed} Passed, ${failed} Failed ===`);
  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
