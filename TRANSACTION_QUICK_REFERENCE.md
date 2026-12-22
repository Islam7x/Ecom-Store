# Transaction Implementation - Quick Reference

## Summary

MongoDB transactions are used for critical operations where **multiple documents must succeed or fail together**. On a standalone database the helper safely falls back to sequential execution.

---

## What Was Changed

### 1. **Checkout Session** → Transactional ✅

- **File:** `server/controllers/checkoutController.js`
- **Why:** Stock reduction + Order creation must be atomic
- **Benefit:** No lost stock if order creation fails

### 2. **Checkout Expiration** → Transactional ✅

- **File:** `server/controllers/webhookController.js`
- **Why:** Stock release + Order cancellation must be atomic
- **Benefit:** Stock and order status always consistent

### 3. **Delete Address** → Transactional ✅

- **File:** `server/controllers/addressController.js`
- **Why:** Delete + reassign default must be atomic
- **Benefit:** User always has a default address

### 4. **Payment Completion** → Transactional ✅

- **File:** `server/controllers/webhookController.js`
- **Why:** Order status update + coupon redemption must be atomic
- **Benefit:** Coupon counts stay consistent with paid orders

### 5. **Transaction Helper** → Utility ✅

- **File:** `server/lib/transactionHelper.js`
- **Features:** Clean wrapper around Mongoose sessions with fallback on standalone MongoDB

---

## What Didn't Change (No Transactions Needed)

These operations touch a single document and are already atomic:

❌ User registration/login → Single User document  
❌ Product queries → Read-only  
❌ Address create/update (except delete) → Single Address document  
❌ Google auth → Single User document

---

## Implementation Pattern

```javascript
// Import the helper
const { withTransaction } = require("../lib/transactionHelper");

// Use it for multi-document operations
await withTransaction(async (session) => {
  // Update document 1
  await Model1.updateOne({...}, {...}, { session });

  // Update document 2
  await Model2.findByIdAndUpdate(..., { session });

  // Create document 3
  await Model3.create([...], { session });

  // All succeed or all rollback ✅
});
```

---

## Key Benefits

| Benefit               | Details                                      |
| --------------------- | -------------------------------------------- |
| **Data Consistency**  | Multiple documents update as one atomic unit |
| **Error Recovery**    | Automatic rollback if any operation fails    |
| **No Manual Cleanup** | No need for manual rollback logic            |
| **Transparent**       | Same API, just add `{ session }` parameter   |

---

## Documentation

See `TRANSACTION_IMPLEMENTATION.md` for:

- Detailed before/after comparison
- Code examples for each transaction
- Performance considerations
- Testing checklist
- Deployment requirements

---

## Testing Commands

```bash
# Run tests to verify no regressions
cd server
npm test

# Key test scenarios to verify:
# 1. Checkout with insufficient stock
# 2. Webhook with network interruption
# 3. Delete default address
# 4. Concurrent checkout attempts
```

---

## Deployment Prerequisites

✅ MongoDB 4.0+ (supports transactions)  
✅ Replica set recommended for production (single-node replica set is enough)  
✅ Without transactions the helper logs a warning and runs sequentially  
✅ No code changes needed for client  
✅ No database migrations required
