import { useEffect, useState } from 'react';
import api from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function MaintenancePage() {
  const { activeSocietyId } = useAuth();
  const [bills, setBills] = useState([]);
  const [statusByBillId, setStatusByBillId] = useState({});

  const getBillStatus = (requests) => {
    if (!requests || requests.length === 0) {
      return 'Pending';
    }

    if (requests.some((request) => request.status === 'approved')) {
      return 'Fulfilled';
    }

    if (requests.some((request) => request.status === 'pending')) {
      return 'Pending Verification';
    }

    if (requests.some((request) => request.status === 'rejected')) {
      return 'Rejected';
    }

    return 'Pending';
  };

  useEffect(() => {
    const load = async () => {
      const params = activeSocietyId ? { societyId: activeSocietyId } : undefined;
      const [billsRes, paymentsRes] = await Promise.all([api.get('/bills', { params }), api.get('/payments', { params })]);
      const paymentBuckets = paymentsRes.data.reduce((acc, payment) => {
        const billId = payment.bill?._id;
        if (!billId) {
          return acc;
        }
        if (!acc[billId]) {
          acc[billId] = [];
        }
        acc[billId].push(payment);
        return acc;
      }, {});

      const computedStatus = {};
      billsRes.data.forEach((bill) => {
        computedStatus[bill._id] = getBillStatus(paymentBuckets[bill._id] || []);
      });

      setBills(billsRes.data);
      setStatusByBillId(computedStatus);
    };
    load();
  }, [activeSocietyId]);

  const statusClassName = (status) => {
    if (status === 'Fulfilled') return 'status-badge fulfilled';
    if (status === 'Pending Verification') return 'status-badge verifying';
    if (status === 'Rejected') return 'status-badge rejected';
    return 'status-badge pending';
  };

  return (
    <section className="stack-lg">
      <h2>Maintenance Bills</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Title</th>
              <th>Month/Year</th>
              <th>Base</th>
              <th>Total</th>
              <th>Due Date</th>
              <th>Payment Status</th>
            </tr>
          </thead>
          <tbody>
            {bills.map((bill) => (
              <tr key={bill._id}>
                <td>{bill.title}</td>
                <td>{bill.month}/{bill.year}</td>
                <td>{bill.baseAmount}</td>
                <td>{bill.totalAmount}</td>
                <td>{new Date(bill.dueDate).toLocaleDateString()}</td>
                <td>
                  <span className={statusClassName(statusByBillId[bill._id])}>{statusByBillId[bill._id] || 'Pending'}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mobile-cards">
        {bills.map((bill) => (
          <article key={bill._id} className="item-card">
            <h3>{bill.title}</h3>
            <p>Period: {bill.month}/{bill.year}</p>
            <p>Base: {bill.baseAmount}</p>
            <p>Total: {bill.totalAmount}</p>
            <p>Due: {new Date(bill.dueDate).toLocaleDateString()}</p>
            <p>
              Status:{' '}
              <span className={statusClassName(statusByBillId[bill._id])}>{statusByBillId[bill._id] || 'Pending'}</span>
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
