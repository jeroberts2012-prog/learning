'use strict';

const express = require('express');
const router = express.Router();
const { requireAuth } = require('./auth');
const { stmts } = require('../db');

const VALID_STATUSES = ['Received', 'In Progress', 'Ready for Pickup', 'Completed'];

// All dashboard routes require auth
router.use(requireAuth);

// GET /api/dashboard/orders?status=
router.get('/orders', (req, res) => {
  try {
    const { status } = req.query;
    let orders;
    if (status && VALID_STATUSES.includes(status)) {
      orders = stmts.listOrdersByStatus.all(status);
    } else {
      orders = stmts.listOrders.all();
    }
    res.json(orders);
  } catch (err) {
    console.error('Error listing orders:', err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/dashboard/orders/:id
router.get('/orders/:id', (req, res) => {
  try {
    const order = stmts.getOrder.get(Number(req.params.id));
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    res.json(order);
  } catch (err) {
    console.error('Error fetching order:', err);
    res.status(500).json({ error: 'Server error.' });
  }
});

// PATCH /api/dashboard/orders/:id
router.patch('/orders/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = stmts.getOrder.get(id);
    if (!existing) return res.status(404).json({ error: 'Order not found.' });

    const { status, checkin_attendant, washfold_attendant, attendant_notes } = req.body;

    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status value.' });
    }

    stmts.updateOrder.run({
      id,
      status: status !== undefined ? status : existing.status,
      checkin_attendant: checkin_attendant !== undefined ? checkin_attendant : existing.checkin_attendant,
      washfold_attendant: washfold_attendant !== undefined ? washfold_attendant : existing.washfold_attendant,
      attendant_notes: attendant_notes !== undefined ? attendant_notes : existing.attendant_notes,
    });

    const updated = stmts.getOrder.get(id);
    res.json(updated);
  } catch (err) {
    console.error('Error updating order:', err);
    res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
