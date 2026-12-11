const fs = require('fs/promises');
const path = require('path');
const connectDB = require('../config/db');
const { validateConfigOnStartup } = require('../config/env');
const User = require('../models/User');
const Ticket = require('../models/Ticket');
const TicketActivity = require('../models/TicketActivity');
const KnowledgeDocument = require('../models/KnowledgeDocument');
const Notification = require('../models/Notification');
const { processKnowledgeDocument } = require('../services/knowledgeService');

const SAMPLE_GUIDES = [
  {
    filename: 'wifi-connectivity-guide.txt',
    documentName: 'Wi-Fi Connectivity Troubleshooting Guide',
    category: 'Network',
    content: `Wi-Fi Connectivity Troubleshooting Guide

1. Verify Wi-Fi is enabled on your laptop and Airplane Mode is turned off.
2. Check if the correct corporate SSID (e.g., Corp-WiFi) is selected and reconnect.
3. Forget the saved Wi-Fi network in Network Settings, then reconnect and re-enter credentials.
4. Run Windows Network Troubleshooter or toggle the wireless adapter off and on in Device Manager.
5. Open Command Prompt and run ipconfig /release followed by ipconfig /renew and ipconfig /flushdns.
6. Restart your laptop and verify if other devices can connect to the same access point.`,
  },
  {
    filename: 'slow-system-performance-guide.txt',
    documentName: 'Slow System Performance Troubleshooting Guide',
    category: 'Software',
    content: `Slow System Performance Troubleshooting Guide

1. Open Task Manager (Ctrl + Shift + Esc) and inspect CPU, Memory, and Disk usage for runaway processes.
2. Close unused browser tabs and heavy background applications.
3. Check startup programs in Task Manager and disable non-essential startup apps.
4. Verify at least 15 percent of your primary drive (C:) has free disk space; run Disk Cleanup if space is low.
5. Check Windows Update and install pending critical updates, then perform a full restart (not Sleep).
6. Run a quick antivirus/malware scan using Windows Security.`,
  },
  {
    filename: 'printer-not-responding-guide.txt',
    documentName: 'Printer Not Responding Troubleshooting Guide',
    category: 'Printer',
    content: `Printer Not Responding Troubleshooting Guide

1. Confirm the printer is powered on, has paper and toner, and shows no blinking error lights.
2. Verify the USB cable is firmly connected or the network printer is on the same Wi-Fi/LAN subnet.
3. Open Devices and Printers, right-click the printer, select See what's printing, and clear stuck print jobs.
4. Ensure "Use Printer Offline" and "Pause Printing" are unchecked in the print queue menu.
5. Restart the Print Spooler service via services.msc (right-click Print Spooler -> Restart).
6. Remove and re-add the printer or reinstall the official printer driver if the issue continues.`,
  },
  {
    filename: 'login-access-issues-guide.txt',
    documentName: 'System Login and Account Lockout Guide',
    category: 'Access & Auth',
    content: `System Login and Account Lockout Guide

1. Check that Caps Lock is off and the keyboard layout is set to English (US).
2. Verify whether you are logging in with your corporate email or username as required.
3. If your account is locked after multiple failed attempts, wait 15 minutes or request an unlock from IT Support.
4. Test network or VPN connectivity if authenticating against an Active Directory or SSO account.
5. Use the self-service password reset portal if your password has expired.`,
  },
  {
    filename: 'blue-screen-bsod-guide.txt',
    documentName: 'Blue Screen Error (BSOD) Troubleshooting Guide',
    category: 'Hardware',
    content: `Blue Screen Error (BSOD) Troubleshooting Guide

1. Note the exact stop code shown on the blue screen (for example, MEMORY_MANAGEMENT or CRITICAL_PROCESS_DIED).
2. Disconnect recently attached USB peripherals or external docking stations and reboot.
3. Boot into Safe Mode if Windows fails to reach the desktop normally.
4. Update graphics, chipset, and network drivers from the laptop manufacturer support utility.
5. Run Windows Memory Diagnostic (mdsched.exe) and System File Checker (sfc /scannow) from an elevated terminal.
6. Report repeated blue screen errors with the stop code and minidump logs to IT Support.`,
  },
];

async function runSeed() {
  const cfg = validateConfigOnStartup();
  await connectDB(cfg.mongoUri);

  console.log('[Seed] Creating demo accounts if not present...');

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@helpdesk.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'System Admin',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      department: 'IT Operations',
    });
  }

  let staff1 = await User.findOne({ email: 'staff@helpdesk.local' });
  if (!staff1) {
    staff1 = await User.create({
      name: 'Priya Nair',
      email: 'staff@helpdesk.local',
      password: 'Password@123',
      role: 'staff',
      department: 'IT Support',
    });
  }

  let employee = await User.findOne({ email: 'employee@helpdesk.local' });
  if (!employee) {
    employee = await User.create({
      name: 'Alex Morgan',
      email: 'employee@helpdesk.local',
      password: 'Password@123',
      role: 'employee',
      department: 'Finance',
    });
  }

  const existingTickets = await Ticket.countDocuments();
  if (existingTickets === 0) {
    const t1 = await Ticket.create({
      title: 'Laptop unable to connect to office Wi-Fi',
      description: 'Corp-WiFi disconnects every 2 minutes on 3rd floor workstation.',
      category: 'Network',
      priority: 'High',
      status: 'In Progress',
      createdBy: employee._id,
      assignedTo: staff1._id,
      employeeDetails: { department: 'Finance', location: 'Floor 3 - Desk 14' },
    });

    await TicketActivity.create({
      ticketId: t1._id,
      action: 'CREATED',
      description: `Ticket ${t1.ticketId} created`,
      performedBy: employee._id,
    });

    await Notification.create({
      userId: staff1._id,
      ticketId: t1._id,
      message: `Ticket ${t1.ticketId} assigned to you.`,
      type: 'ticket_assigned',
    });

    const t2 = await Ticket.create({
      title: 'Shared printer on Floor 2 offline',
      description: 'Print jobs stay queued indefinitely on HP LaserJet.',
      category: 'Printer',
      priority: 'Medium',
      status: 'Open',
      createdBy: employee._id,
      employeeDetails: { department: 'Finance', location: 'Floor 2' },
    });

    await TicketActivity.create({
      ticketId: t2._id,
      action: 'CREATED',
      description: `Ticket ${t2.ticketId} created`,
      performedBy: employee._id,
    });
  }

  const kbDir = path.resolve(__dirname, '..', 'uploads', 'knowledge');
  await fs.mkdir(kbDir, { recursive: true });

  for (const guide of SAMPLE_GUIDES) {
    const existingDoc = await KnowledgeDocument.findOne({ documentName: guide.documentName });
    if (existingDoc) continue;

    const filePath = path.join(kbDir, guide.filename);
    await fs.writeFile(filePath, guide.content, 'utf-8');
    const stat = await fs.stat(filePath);

    const doc = await KnowledgeDocument.create({
      documentName: guide.documentName,
      fileType: 'txt',
      filePath,
      fileSize: stat.size,
      category: guide.category,
      uploadedBy: admin._id,
      processingStatus: 'pending',
    });

    await processKnowledgeDocument(doc);
    console.log(`[Seed] Processed KB guide: ${guide.documentName}`);
  }

  console.log('[Seed] Done! Demo credentials:');
  console.log(`  Admin:    ${adminEmail} / ${adminPassword}`);
  console.log('  Staff:    staff@helpdesk.local / Password@123');
  console.log('  Employee: employee@helpdesk.local / Password@123');
  process.exit(0);
}

runSeed().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
