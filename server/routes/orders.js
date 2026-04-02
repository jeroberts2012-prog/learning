'use strict';

const express = require('express');
const router = express.Router();
const { getNextOrderNumber, stmts } = require('../db');

const VALID_DETERGENTS = ['All Free N Clear', 'Tide'];
const VALID_SOFTENERS = ['Downy', 'Bounce', 'No Softener'];
const VALID_PAYMENTS = ['Cash', 'Credit/Debit Card'];
const VALID_PICKUP = ['Self', 'Other'];

router.post('/', (req, res) => {
  const {
    drop_off_date,
    pick_up_date,
    customer_name,
    address,
    email,
    phone,
    detergent,
    fabric_softener,
    payment_type,
    pickup_person,
    pickup_person_name,
    customer_notes,
  } = req.body;

  const errors = {};

  if (!customer_name || !customer_name.trim()) {
    errors.customer_name = 'Customer name is required.';
  }
  if (!VALID_DETERGENTS.includes(detergent)) {
    errors.detergent = 'Please select a detergent.';
  }
  if (!VALID_SOFTENERS.includes(fabric_softener)) {
    errors.fabric_softener = 'Please select a fabric softener option.';
  }
  if (!VALID_PAYMENTS.includes(payment_type)) {
    errors.payment_type = 'Please select a payment type.';
  }
  if (!VALID_PICKUP.includes(pickup_person)) {
    errors.pickup_person = 'Please select an authorized pickup person.';
  }
  if (pickup_person === 'Other' && (!pickup_person_name || !pickup_person_name.trim())) {
    errors.pickup_person_name = 'Name is required when pickup person is Other.';
  }

  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ errors });
  }

  try {
    const order_number = getNextOrderNumber();

    stmts.insertOrder.run({
      order_number,
      drop_off_date: drop_off_date || null,
      pick_up_date: pick_up_date || null,
      customer_name: customer_name.trim(),
      address: address ? address.trim() : null,
      email: email ? email.trim() : null,
      phone: phone ? phone.trim() : null,
      detergent,
      fabric_softener,
      payment_type,
      pickup_person,
      pickup_person_name: pickup_person === 'Other' ? pickup_person_name.trim() : null,
      customer_notes: customer_notes ? customer_notes.trim() : null,
    });

    res.status(201).json({
      order_number,
      message: 'Order submitted successfully.',
    });
  } catch (err) {
    console.error('Error inserting order:', err);
    res.status(500).json({ error: 'Server error. Please try again.' });
  }
});

module.exports = router;
