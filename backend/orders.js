const o = (orderId, customerName, phoneLast4, item, value, paymentMethod, status, notes) =>
  ({ orderId, customerName, phoneLast4, item, value, paymentMethod, status, notes });
export const seedOrders = [
  o('ORD-101','Priya Sharma','4321','Vitamin C Serum (30ml)',699,'Prepaid','Out for Delivery','BlueDart BD-982103. Expected by 6 PM today.'),
  o('ORD-102','Rahul Verma','8890','Hydrating Sunscreen SPF 50',499,'Prepaid','Delivered','Delhivery DL-441029. Delivered 14 days ago.'),
  o('ORD-103','Ananya Patel','1177','Green Tea Face Wash + Toner',850,'COD','Processing','Ordered 3 hours ago.'),
  o('ORD-104','Karan Mehta','5602','Night Repair Cream',1250,'Prepaid','Delivered','BlueDart BD-982377. Delivered 3 days ago.'),
  o('ORD-105','Sneha Iyer','7345','Skincare Gift Box',2799,'Prepaid','Shipped','Delhivery DL-441506. Expected in 2 days.'),
  o('ORD-106','Imran Khan','2468','Rose Toner (glass bottle)',450,'COD','Delivered','BlueDart BD-982410. Delivered yesterday.')
];
