---- MODULE Order ----
EXTENDS Naturals
VARIABLES status, refunds

vars == <<status, refunds>>

Init == status = "waiting" /\ refunds = 0

Pay == status = "waiting" /\ status' = "paid" /\ UNCHANGED refunds
Cancel == status \in {"waiting", "paid"} /\ status' = "cancelled"
          /\ refunds' = IF status = "paid" THEN refunds + 1 ELSE refunds
\* The late webhook pays a cancelled order and refunds it again.
LatePay == status = "cancelled" /\ refunds < 2 /\ refunds' = refunds + 1 /\ UNCHANGED status
Ship == status = "paid" /\ status' = "shipped" /\ UNCHANGED refunds
Done == status \in {"shipped", "cancelled"} /\ UNCHANGED vars

Next == Pay \/ Cancel \/ LatePay \/ Ship \/ Done
Spec == Init /\ [][Next]_vars

TypeOK == status \in {"waiting", "paid", "shipped", "cancelled"} /\ refunds \in 0..2
RefundedOnce == refunds <= 1
NeverShips == status /= "shipped"
NotShippedAndCancelled == status \in {"waiting", "paid", "shipped", "cancelled"}
====
