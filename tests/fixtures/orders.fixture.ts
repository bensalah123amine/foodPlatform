export const orderFixtures = {
  /**
   * Basic order
   */
  basicOrder: {
    id: 1,
    user_id: 1,
    restaurant_id: 1,
    order_number: 'ORD-2023-001',
    status: 'pending',
    total_amount: 25.98,
    subtotal: 22.00,
    tax_amount: 1.98,
    delivery_fee: 2.00,
    discount_amount: 0.00,
    payment_status: 'pending',
    payment_method: 'credit_card',
    payment_gateway: 'stripe',
    delivery_address_id: 1,
    special_instructions: 'Please ring the doorbell',
    estimated_delivery_time: new Date(Date.now() + 45 * 60 * 1000), // 45 minutes from now
    created_at: new Date('2023-01-01T10:00:00Z'),
    updated_at: new Date('2023-01-01T10:00:00Z')
  },

  /**
   * Order with items
   */
  orderWithItems: {
    order: {
      id: 2,
      user_id: 1,
      restaurant_id: 1,
      order_number: 'ORD-2023-002',
      status: 'confirmed',
      total_amount: 35.97,
      subtotal: 31.98,
      tax_amount: 2.99,
      delivery_fee: 3.00,
      discount_amount: 2.00,
      payment_status: 'paid',
      payment_method: 'credit_card',
      payment_gateway: 'stripe',
      delivery_address_id: 1,
      special_instructions: 'Leave at front door',
      estimated_delivery_time: new Date(Date.now() + 30 * 60 * 1000),
      created_at: new Date('2023-01-01T11:00:00Z'),
      updated_at: new Date('2023-01-01T11:15:00Z')
    },
    items: [
      {
        id: 1,
        order_id: 2,
        menu_item_id: 1,
        quantity: 2,
        unit_price: 12.99,
        total_price: 25.98,
        special_instructions: 'Extra cheese',
        created_at: new Date('2023-01-01T11:00:00Z')
      },
      {
        id: 2,
        order_id: 2,
        menu_item_id: 2,
        quantity: 1,
        unit_price: 5.99,
        total_price: 5.99,
        special_instructions: 'No onions',
        created_at: new Date('2023-01-01T11:00:00Z')
      }
    ]
  },

  /**
   * Delivered order
   */
  deliveredOrder: {
    id: 3,
    user_id: 1,
    restaurant_id: 1,
    order_number: 'ORD-2023-003',
    status: 'delivered',
    total_amount: 18.99,
    subtotal: 15.99,
    tax_amount: 1.20,
    delivery_fee: 2.00,
    discount_amount: 0.20,
    payment_status: 'paid',
    payment_method: 'cash',
    payment_gateway: 'cash',
    delivery_address_id: 1,
    special_instructions: 'Call when arrived',
    estimated_delivery_time: new Date('2023-01-01T12:00:00Z'),
    actual_delivery_time: new Date('2023-01-01T12:15:00Z'),
    created_at: new Date('2023-01-01T11:30:00Z'),
    updated_at: new Date('2023-01-01T12:15:00Z')
  },

  /**
   * Cancelled order
   */
  cancelledOrder: {
    id: 4,
    user_id: 1,
    restaurant_id: 1,
    order_number: 'ORD-2023-004',
    status: 'cancelled',
    total_amount: 22.99,
    subtotal: 19.99,
    tax_amount: 1.50,
    delivery_fee: 2.00,
    discount_amount: 0.50,
    payment_status: 'refunded',
    payment_method: 'credit_card',
    payment_gateway: 'stripe',
    delivery_address_id: 1,
    special_instructions: '',
    cancellation_reason: 'Customer requested cancellation',
    cancelled_at: new Date('2023-01-01T11:45:00Z'),
    created_at: new Date('2023-01-01T11:30:00Z'),
    updated_at: new Date('2023-01-01T11:45:00Z')
  },

  /**
   * Order creation data
   */
  createOrderData: {
    user_id: 1,
    restaurant_id: 1,
    items: [
      {
        menu_item_id: 1,
        quantity: 1,
        special_instructions: 'Extra sauce'
      },
      {
        menu_item_id: 2,
        quantity: 2,
        special_instructions: 'No pickles'
      }
    ],
    delivery_address_id: 1,
    payment_method: 'credit_card',
    promo_code: 'SAVE10',
    special_instructions: 'Please call when arrived'
  },

  /**
   * Order update data
   */
  updateOrderData: {
    status: 'confirmed',
    special_instructions: 'Updated instructions',
    estimated_delivery_time: new Date(Date.now() + 40 * 60 * 1000)
  },

  /**
   * Order status history
   */
  statusHistory: [
    {
      id: 1,
      order_id: 1,
      status: 'pending',
      notes: 'Order placed',
      created_at: new Date('2023-01-01T10:00:00Z')
    },
    {
      id: 2,
      order_id: 1,
      status: 'confirmed',
      notes: 'Order confirmed by restaurant',
      created_at: new Date('2023-01-01T10:05:00Z')
    },
    {
      id: 3,
      order_id: 1,
      status: 'preparing',
      notes: 'Order is being prepared',
      created_at: new Date('2023-01-01T10:15:00Z')
    },
    {
      id: 4,
      order_id: 1,
      status: 'ready_for_delivery',
      notes: 'Order is ready for pickup',
      created_at: new Date('2023-01-01T10:30:00Z')
    },
    {
      id: 5,
      order_id: 1,
      status: 'out_for_delivery',
      notes: 'Order is out for delivery',
      created_at: new Date('2023-01-01T10:35:00Z')
    },
    {
      id: 6,
      order_id: 1,
      status: 'delivered',
      notes: 'Order delivered successfully',
      created_at: new Date('2023-01-01T10:45:00Z')
    }
  ],

  /**
   * Delivery addresses
   */
  deliveryAddresses: [
    {
      id: 1,
      user_id: 1,
      label: 'Home',
      address_line_1: '123 Main Street',
      address_line_2: 'Apt 4B',
      city: 'Test City',
      state: 'Test State',
      postal_code: '12345',
      country: 'US',
      latitude: 40.7128,
      longitude: -74.0060,
      is_default: true,
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01')
    },
    {
      id: 2,
      user_id: 1,
      label: 'Work',
      address_line_1: '456 Business Ave',
      address_line_2: 'Suite 200',
      city: 'Test City',
      state: 'Test State',
      postal_code: '12346',
      country: 'US',
      latitude: 40.7589,
      longitude: -73.9851,
      is_default: false,
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01')
    }
  ],

  /**
   * Promo codes
   */
  promoCodes: [
    {
      id: 1,
      code: 'SAVE10',
      description: '10% off your order',
      discount_type: 'percentage',
      discount_value: 10,
      minimum_order_amount: 20.00,
      maximum_discount: 5.00,
      usage_limit: 100,
      used_count: 25,
      is_active: true,
      valid_from: new Date('2023-01-01'),
      valid_until: new Date('2023-12-31'),
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01')
    },
    {
      id: 2,
      code: 'FREEDELIVERY',
      description: 'Free delivery on orders over $30',
      discount_type: 'fixed',
      discount_value: 3.99,
      minimum_order_amount: 30.00,
      maximum_discount: 3.99,
      usage_limit: 50,
      used_count: 10,
      is_active: true,
      valid_from: new Date('2023-01-01'),
      valid_until: new Date('2023-06-30'),
      created_at: new Date('2023-01-01'),
      updated_at: new Date('2023-01-01')
    }
  ],

  /**
   * Order filters for search
   */
  orderFilters: {
    user_id: 1,
    restaurant_id: 1,
    status: 'delivered',
    payment_status: 'paid',
    date_from: '2023-01-01',
    date_to: '2023-01-31',
    min_amount: 10.00,
    max_amount: 50.00
  },

  /**
   * Order statistics
   */
  orderStats: {
    total_orders: 150,
    total_revenue: 3750.50,
    average_order_value: 25.00,
    orders_by_status: {
      pending: 5,
      confirmed: 8,
      preparing: 12,
      ready_for_delivery: 3,
      out_for_delivery: 7,
      delivered: 110,
      cancelled: 5
    },
    orders_by_payment_method: {
      credit_card: 80,
      cash: 45,
      debit_card: 20,
      wallet: 5
    }
  }
};





