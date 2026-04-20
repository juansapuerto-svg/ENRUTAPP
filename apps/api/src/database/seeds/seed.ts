import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { config } from 'dotenv';
import { Company } from '../entities/company.entity';
import { User, UserRole } from '../entities/user.entity';
import { Vehicle, VehicleStatus } from '../entities/vehicle.entity';

config();

async function seed() {
  const dataSource = new DataSource({
    type: 'postgres',
    url: process.env.DATABASE_URL || 'postgres://enrutapp:enrutapp_secret@localhost:5432/enrutapp',
    entities: [__dirname + '/../entities/*.entity.{ts,js}'],
    synchronize: true, // Solo para seed
    logging: false,
  });

  await dataSource.initialize();
  console.log('📦 Conexión a base de datos establecida.');

  const userRepo = dataSource.getRepository(User);
  const companyRepo = dataSource.getRepository(Company);
  const vehicleRepo = dataSource.getRepository(Vehicle);

  // ── Superadmin ─────────────────────────────────────────────────────────────
  const superadminEmail = process.env.SUPERADMIN_EMAIL || 'superadmin@enrutapp.com';
  const existingSuperadmin = await userRepo.findOne({ where: { email: superadminEmail } });

  if (!existingSuperadmin) {
    const passwordHash = await bcrypt.hash(
      process.env.SUPERADMIN_PASSWORD || 'SuperAdmin2026!',
      12,
    );
    await userRepo.save(
      userRepo.create({
        name: 'Super Administrador',
        email: superadminEmail,
        passwordHash,
        role: UserRole.SUPERADMIN,
        companyId: null,
      }),
    );
    console.log(`✅ Superadmin creado: ${superadminEmail}`);
  } else {
    console.log(`ℹ️  Superadmin ya existe: ${superadminEmail}`);
  }

  // ── Empresa demo ────────────────────────────────────────────────────────────
  let company = await companyRepo.findOne({ where: { nit: '900123456-1' } });
  if (!company) {
    company = await companyRepo.save(
      companyRepo.create({
        name: 'Transportes Boyacá SAS',
        nit: '900123456-1',
        contactEmail: 'contacto@transportesboyaca.com',
        isActive: true,
      }),
    );
    console.log('✅ Empresa demo creada: Transportes Boyacá SAS');
  } else {
    console.log('ℹ️  Empresa demo ya existe.');
  }

  // ── Admin demo ──────────────────────────────────────────────────────────────
  const adminEmail = 'admin@transportesboyaca.com';
  if (!(await userRepo.findOne({ where: { email: adminEmail } }))) {
    const passwordHash = await bcrypt.hash('Admin2026!', 12);
    await userRepo.save(
      userRepo.create({
        companyId: company.id,
        name: 'Carlos Administrador',
        email: adminEmail,
        passwordHash,
        role: UserRole.ADMIN,
        phone: '3001234567',
      }),
    );
    console.log(`✅ Admin demo creado: ${adminEmail}`);
  }

  // ── Conductor demo ──────────────────────────────────────────────────────────
  const driverEmail = 'conductor@transportesboyaca.com';
  if (!(await userRepo.findOne({ where: { email: driverEmail } }))) {
    const passwordHash = await bcrypt.hash('Driver2026!', 12);
    await userRepo.save(
      userRepo.create({
        companyId: company.id,
        name: 'Pedro Ramírez',
        email: driverEmail,
        passwordHash,
        role: UserRole.DRIVER,
        phone: '3157654321',
      }),
    );
    console.log(`✅ Conductor demo creado: ${driverEmail}`);
  }

  // ── Cliente demo ────────────────────────────────────────────────────────────
  const clientEmail = 'cliente@empresa.com';
  if (!(await userRepo.findOne({ where: { email: clientEmail } }))) {
    const passwordHash = await bcrypt.hash('Client2026!', 12);
    await userRepo.save(
      userRepo.create({
        companyId: company.id,
        name: 'Empresa Importadora SAS',
        email: clientEmail,
        passwordHash,
        role: UserRole.CLIENT,
        phone: '3209876543',
      }),
    );
    console.log(`✅ Cliente demo creado: ${clientEmail}`);
  }

  // ── Vehículo demo ───────────────────────────────────────────────────────────
  const existingVehicle = await vehicleRepo.findOne({ where: { plate: 'TBY001' } });
  if (!existingVehicle) {
    await vehicleRepo.save(
      vehicleRepo.create({
        companyId: company.id,
        plate: 'TBY001',
        type: 'Camión de carga',
        capacity: 10000,
        status: VehicleStatus.AVAILABLE,
      }),
    );
    console.log('✅ Vehículo demo creado: TBY001');
  }

  await dataSource.destroy();
  console.log('\n🚀 Seed completado exitosamente.');
  console.log('\nCredenciales de acceso:');
  console.log('  Superadmin  → superadmin@enrutapp.com  / SuperAdmin2026!');
  console.log('  Admin       → admin@transportesboyaca.com / Admin2026!');
  console.log('  Conductor   → conductor@transportesboyaca.com / Driver2026!');
  console.log('  Cliente     → cliente@empresa.com / Client2026!');
}

seed().catch((err) => {
  console.error('❌ Error en el seed:', err);
  process.exit(1);
});
