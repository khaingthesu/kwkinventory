import { useState } from 'react'
import { Alert, Badge, Button, Form, Modal, Table } from 'react-bootstrap'
import { Link, useOutletContext } from 'react-router-dom'
import BeltBadge from './BeltBadge.jsx'
import { buildOrderingList } from '../lib/ordering.js'
import OrderHistory from './OrderHistory.jsx'

function OrderingList() {
const { students, markOrderReceived } = useOutletContext()
const [receiving, setReceiving] = useState({})
const [error, setError] = useState('')
const [notice, setNotice] = useState('')
const [selectedOrder, setSelectedOrder] = useState(null)
const [orderedDate, setOrderedDate] = useState('')
const [deliveredDate, setDeliveredDate] = useState('')
const [receiptError, setReceiptError] = useState('')
const orders = buildOrderingList(students)
const total = orders.reduce((sum, order) => sum + order.quantity, 0)
const missingSizes = orders.filter((order) => !order.size).reduce((sum, order) => sum + order.quantity, 0)

async function handleReceived(event) {
event.preventDefault()
const order = selectedOrder
if (!order) return
if (receiving[order.key]) return
setReceiving((previous) => ({ ...previous, [order.key]: true }))
setError('')
setNotice('')
setReceiptError('')
try {
    await markOrderReceived(order, orderedDate, deliveredDate)
    setNotice('Order saved to history. In stock: Yes.')
    setSelectedOrder(null)
} catch (err) {
    setReceiptError(err.code ? 'Unable to save. Check your connection and publish the updated Firestore rules.' : err.message)
} finally {
    setReceiving((previous) => ({ ...previous, [order.key]: false }))
}
}

return (
<section className="students-panel" aria-labelledby="ordering-heading">
    <div className="students-header">
    <div>
        <span className="eyebrow">TO ORDER</span>
        <h1 id="ordering-heading">Ordering List</h1>
    </div>
    <Badge className="students-count">{total} {total === 1 ? 'belt' : 'belts'} to order</Badge>
    </div>
    {error && <Alert variant="danger" role="alert">{error}</Alert>}
    {notice && <p role="status" className="text-success small">{notice}</p>}
    {missingSizes > 0 && <Alert variant="warning">
    {missingSizes} {missingSizes === 1 ? 'student missing a belt size.' : 'students missing belt sizes.'}
    </Alert>}
    {orders.length === 0 ? (
    <div className="ordering-empty">
        <h2>Nothing to order yet</h2>
        <Link to="/" className="btn btn-primary">Check belt stock</Link>
    </div>
    ) : (
    <Table responsive className="students-table ordering-table">
        <caption className="visually-hidden">Belts to order, grouped by belt level and size</caption>
        <thead><tr>
        <th scope="col">Belt to order</th><th scope="col">Size</th><th scope="col">Quantity</th><th scope="col">For students</th><th scope="col">Delivery</th>
        </tr></thead>
        <tbody>{orders.map((order) => (
        <tr key={order.key}>
            <th scope="row"><BeltBadge belt={order.belt} /></th>
            <td>{order.size || <span className="text-danger">Size needed</span>}</td>
            <td><span className="order-quantity">{order.quantity}</span></td>
            <td><ul className="order-students">{order.students.map((student) => <li key={student.id}>{student.name}</li>)}</ul></td>
            <td><Button variant="outline-success" size="sm" disabled={Boolean(receiving[order.key])}
            aria-label={`Mark ${order.belt}, size ${order.size || 'not set'}, received`}
            onClick={() => {
                setSelectedOrder(order)
                setOrderedDate('')
                setDeliveredDate('')
                setReceiptError('')
            }}>
            {receiving[order.key] ? 'Saving…' : 'Received'}
            </Button></td>
        </tr>
        ))}</tbody>
        <tfoot><tr><th scope="row" colSpan={2}>Total belts</th><td className="fw-semibold">{total}</td><td colSpan={2} /></tr></tfoot>
    </Table>
    )}
    <OrderHistory />
    <Modal show={selectedOrder !== null} onHide={() => { if (!receiving[selectedOrder?.key]) setSelectedOrder(null) }} centered aria-labelledby="receipt-title">
      <Form onSubmit={handleReceived}>
        <Modal.Header closeButton={!receiving[selectedOrder?.key]}><Modal.Title id="receipt-title">Receive order</Modal.Title></Modal.Header>
        <Modal.Body>
          {receiptError && <Alert variant="danger" role="alert">{receiptError}</Alert>}
          {selectedOrder && <div className="mb-3"><BeltBadge belt={selectedOrder.belt} /><div className="small mt-2">Size {selectedOrder.size || 'not set'} · Quantity {selectedOrder.quantity}</div></div>}
          <Form.Group controlId="order-date" className="mb-3">
            <Form.Label>Ordered date</Form.Label>
            <Form.Control type="date" required value={orderedDate} disabled={Boolean(receiving[selectedOrder?.key])} onChange={(event) => setOrderedDate(event.target.value)} />
          </Form.Group>
          <Form.Group controlId="delivery-date">
            <Form.Label>Delivered date</Form.Label>
            <Form.Control type="date" required min={orderedDate || undefined} value={deliveredDate} disabled={Boolean(receiving[selectedOrder?.key])} onChange={(event) => setDeliveredDate(event.target.value)} />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" disabled={Boolean(receiving[selectedOrder?.key])} onClick={() => setSelectedOrder(null)}>Cancel</Button>
          <Button type="submit" variant="success" disabled={Boolean(receiving[selectedOrder?.key])}>{receiving[selectedOrder?.key] ? 'Saving…' : 'Save received order'}</Button>
        </Modal.Footer>
      </Form>
    </Modal>
</section>
)
}

export default OrderingList
