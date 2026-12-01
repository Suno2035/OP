# Security Specification: Coffee Shop TV Menu & Barista Console

## 1. Data Invariants
1. A `BoardConfig` document at `/boards/{boardId}` holds strictly public display data (no PII like emails or phone numbers) and can only be written by a verified barista/admin (`request.auth.token.email_verified == true` and authorized admin).
2. A `MenuItemDoc` at `/boards/{boardId}/menuItems/{itemId}` MUST belong to an existing parent board (`exists(/databases/$(database)/documents/boards/$(boardId))`), match `boardId == incoming().boardId`, and pass strict field length/type/enum checks.
3. A `BaristaOrder` at `/boards/{boardId}/orders/{orderId}` MUST belong to an existing parent board, use `status in ['preparing', 'ready']`, enforce `createdAt == request.time` on creation and immutability of `createdAt` + `boardId` on update.
4. A `StaffMember` at `/boards/{boardId}/staff/{staffId}` holds employee access records (`role in ['barista', 'manager']`, `active: bool`) keyed by `staffId == sha256(lowercase(email))`. Only the owner can list, create, update, or delete staff records; individual employees may only `get` their own document (`staffId == currentStaffDocId()`).
5. `barista` role is restricted to creating/updating/deleting `orders` and updating only `['available', 'updatedAt']` on `menuItems` (stop-list toggling). `manager` can also edit `boards` and `menuItems`.
6. No unauthenticated or unverified user can create, update, or delete boards, menu items, orders, or staff records.
7. `allow list` rules explicitly evaluate `resource.data.boardId == boardId` with zero database reads (`get()`/`exists()`) inside list rules.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated write to `/boards/kromka-main` (`brandName: "Hacked"`).
2. Signed-in non-staff user attempting to create an order or update `/boards/kromka-main`.
3. Barista user (`role: "barista"`) attempting to update menu prices (`price250`), delete items, or edit `boards/{boardId}`.
4. Manager or barista user attempting to read (`list`) or modify `/boards/kromka-main/staff/{staffId}`.
5. Admin or staff user with `email_verified: false` attempting any write.
6. Shadow field injection on `/boards/kromka-main` (`isVerified: true` extra key).
7. XSS payload in `qrValue` (`"javascript:alert(1)"`) or unsafe `image` URI on `MenuItemDoc`.
8. Staff email mismatch where `sha256(lowercase(email)) != staffId` or `addedBy != request.auth.uid`.
9. Malformed document ID (`"../evil/id"`) on `/boards/kromka-main/menuItems/{itemId}`.
10. Orphaned order/item/staff creation on non-existent board `/boards/nonexistent/...`.
11. Client-forged `updatedAt` timestamp (not equal to `request.time`) or modified immutable `createdAt`/`boardId`.
12. Unbounded arrays (`tags > 4`, `order.items > 12`) or invalid `status: "hacked"` / oversized strings.

