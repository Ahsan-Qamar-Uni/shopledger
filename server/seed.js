const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Customer = require('./models/Customer');
const Product = require('./models/Product');
const Transaction = require('./models/Transaction');
const Expense = require('./models/Expense');

// Load environment variables
dotenv.config();

const seedDatabase = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/shopledger';
    await mongoose.connect(mongoUri);
    console.log('Connected to MongoDB for seeding...');

    const demoEmails = ['owner@demo.com', 'cashier@demo.com', 'demo@shopledger.com'];

    // Remove existing demo users and related data for idempotency
    const existingUsers = await User.find({ email: { $in: demoEmails } });
    if (existingUsers.length > 0) {
      console.log('Clearing existing demo user data...');
      const userIds = existingUsers.map((u) => u._id);
      await Transaction.deleteMany({ userId: { $in: userIds } });
      await Customer.deleteMany({ userId: { $in: userIds } });
      await Product.deleteMany({ userId: { $in: userIds } });
      await Expense.deleteMany({ userId: { $in: userIds } });
      await User.deleteMany({ _id: { $in: userIds } });
    }

    console.log('Creating demo users...');
    // 1. Create Owner User
    const ownerUser = await User.create({
      name: 'Demo Owner',
      email: 'owner@demo.com',
      passwordHash: 'Password123!',
      shopName: 'ShopLedger Demo Superstore',
      role: 'Owner'
    });

    // 2. Create Cashier User
    const cashierUser = await User.create({
      name: 'Demo Cashier',
      email: 'cashier@demo.com',
      passwordHash: 'Password123!',
      shopName: 'ShopLedger Demo Superstore',
      role: 'Cashier'
    });

    // 3. Create Legacy Demo User (for backwards compatibility)
    const legacyUser = await User.create({
      name: 'Demo Owner',
      email: 'demo@shopledger.com',
      passwordHash: 'Password123!',
      shopName: 'ShopLedger Demo Superstore',
      role: 'Owner'
    });

    const owners = [ownerUser, legacyUser];

    for (const owner of owners) {
      console.log(`Seeding data for ${owner.email}...`);

      // Seed Customers
      const customersData = [
        {
          userId: owner._id,
          name: 'Muhammad Ali',
          phone: '03001234567',
          totalBalance: 15000
        },
        {
          userId: owner._id,
          name: 'Usman Ghani',
          phone: '03119876543',
          totalBalance: 0
        },
        {
          userId: owner._id,
          name: 'Sara Ahmed',
          phone: '03215554321',
          totalBalance: -2500
        }
      ];
      const seededCustomers = await Customer.insertMany(customersData);

      // Seed Products (including 2 low-stock items)
      const productsData = [
        {
          userId: owner._id,
          name: 'Premium Basmati Rice 5kg',
          sku: `RICE-5KG-${owner._id.toString().slice(-4)}`,
          price: 1850,
          costPrice: 1500,
          stockQuantity: 45,
          lowStockThreshold: 10
        },
        {
          userId: owner._id,
          name: 'Cooking Oil 3L',
          sku: `OIL-3L-${owner._id.toString().slice(-4)}`,
          price: 1620,
          costPrice: 1350,
          stockQuantity: 28,
          lowStockThreshold: 5
        },
        {
          userId: owner._id,
          name: 'Refined Wheat Flour (Atta) 10kg',
          sku: `ATTA-10KG-${owner._id.toString().slice(-4)}`,
          price: 1400,
          costPrice: 1150,
          stockQuantity: 2, // Low stock (<= 5)
          lowStockThreshold: 5
        },
        {
          userId: owner._id,
          name: 'White Sugar 1kg',
          sku: `SUGAR-1KG-${owner._id.toString().slice(-4)}`,
          price: 150,
          costPrice: 120,
          stockQuantity: 1, // Low stock (<= 10)
          lowStockThreshold: 10
        },
        {
          userId: owner._id,
          name: 'Green Tea Pack 250g',
          sku: `TEA-250G-${owner._id.toString().slice(-4)}`,
          price: 480,
          costPrice: 380,
          stockQuantity: 18,
          lowStockThreshold: 5
        }
      ];
      const seededProducts = await Product.insertMany(productsData);

      // Seed Transactions
      const now = new Date();
      const transactions = [
        new Transaction({
          userId: owner._id,
          customerId: seededCustomers[0]._id,
          type: 'SALE',
          amount: 20000,
          date: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
          notes: 'Bulk purchase',
          items: [
            {
              productId: seededProducts[0]._id,
              name: seededProducts[0].name,
              quantity: 5,
              price: seededProducts[0].price
            }
          ],
          balanceAfter: 20000
        }),
        new Transaction({
          userId: owner._id,
          customerId: seededCustomers[0]._id,
          type: 'PAYMENT',
          amount: 5000,
          date: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
          notes: 'Partial payment',
          balanceAfter: 15000
        }),
        new Transaction({
          userId: owner._id,
          customerId: seededCustomers[1]._id,
          type: 'SALE',
          amount: 1500,
          date: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
          items: [
            {
              productId: seededProducts[3]._id,
              name: seededProducts[3].name,
              quantity: 10,
              price: seededProducts[3].price
            }
          ],
          balanceAfter: 1500
        }),
        new Transaction({
          userId: owner._id,
          customerId: seededCustomers[1]._id,
          type: 'PAYMENT',
          amount: 1500,
          date: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
          notes: 'Full settlement',
          balanceAfter: 0
        }),
        new Transaction({
          userId: owner._id,
          customerId: seededCustomers[2]._id,
          type: 'PAYMENT',
          amount: 2500,
          date: new Date(),
          notes: 'Advance payment',
          balanceAfter: -2500
        })
      ];
      await Transaction.insertMany(transactions);

      // Seed Expenses
      const expenses = [
        {
          userId: owner._id,
          category: 'Rent',
          amount: 5000,
          date: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
          notes: 'Monthly Shop Rent'
        },
        {
          userId: owner._id,
          category: 'Utilities',
          amount: 1200,
          date: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
          notes: 'Electricity bill'
        },
        {
          userId: owner._id,
          category: 'Supplies',
          amount: 800,
          date: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
          notes: 'Packaging bags and receipts'
        }
      ];
      await Expense.insertMany(expenses);
    }

    console.log('\n========================================');
    console.log('DATABASE SEEDING COMPLETED SUCCESSFULLY!');
    console.log('========================================');
    console.log(`Owner Account:`);
    console.log(`  Email: owner@demo.com`);
    console.log(`  Password: Password123!`);
    console.log(`Cashier Account:`);
    console.log(`  Email: cashier@demo.com`);
    console.log(`  Password: Password123!`);
    console.log(`Legacy Demo Account:`);
    console.log(`  Email: demo@shopledger.com`);
    console.log(`  Password: Password123!`);
    console.log('========================================\n');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error.message);
    process.exit(1);
  }
};

seedDatabase();
