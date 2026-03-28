import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const defaultCategories = [
  { name: 'Food & Dining', icon: 'Wallet', color: '#ef4444', isDefault: true },
  { name: 'Transport', icon: 'TrendingUp', color: '#f97316', isDefault: true },
  { name: 'Shopping', icon: 'PieChart', color: '#f59e0b', isDefault: true },
  { name: 'Entertainment', icon: 'BarChart3', color: '#84cc16', isDefault: true },
  { name: 'Bills & Utilities', icon: 'Bell', color: '#22c55e', isDefault: true },
  { name: 'Healthcare', icon: 'Calendar', color: '#14b8a6', isDefault: true },
  { name: 'Education', icon: 'DollarSign', color: '#06b6d4', isDefault: true },
  { name: 'Other', icon: 'Wallet', color: '#6b7280', isDefault: true },
];

async function main() {
  console.log('Seeding default categories...');
  
  for (const category of defaultCategories) {
    const existing = await prisma.category.findFirst({
      where: {
        name: category.name,
        userId: null,
      },
    });

    if (!existing) {
      await prisma.category.create({
        data: {
          ...category,
          userId: null,
        },
      });
      console.log(`Created category: ${category.name}`);
    } else {
      console.log(`Category already exists: ${category.name}`);
    }
  }

  console.log('Seeding completed!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
