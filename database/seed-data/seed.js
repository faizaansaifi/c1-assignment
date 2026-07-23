#!/usr/bin/env node
/**
 * Seed users, tickets (all statuses), and comments for local development.
 *
 * WARNING: Clears users, tickets, and comments before inserting fresh data.
 *
 * Usage (from repo root): npm run db:seed
 */
const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const { connectDB, disconnectDB } = require('../../backend/src/config/db');
const User = require('../../backend/src/models/User');
const Ticket = require('../../backend/src/models/Ticket');
const Comment = require('../../backend/src/models/Comment');

const USERS = [
  {
    name: 'Priya Sharma',
    email: 'priya.sharma@company.internal',
    role: 'Agent',
  },
  {
    name: 'Jordan Lee',
    email: 'jordan.lee@company.internal',
    role: 'Lead',
  },
  {
    name: 'Marcus Webb',
    email: 'marcus.webb@company.internal',
    role: 'Agent',
  },
  {
    name: 'Elena Vasquez',
    email: 'elena.vasquez@company.internal',
    role: 'Admin',
  },
];

function daysAgo(days, hour = 10, minute = 0) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, minute, 0, 0);
  return date;
}

async function clearCollections() {
  console.log('[seed] Clearing existing users, tickets, and comments...');
  await Comment.deleteMany({});
  await Ticket.deleteMany({});
  await User.deleteMany({});
}

async function seedUsers() {
  const users = await User.insertMany(USERS);
  console.log(`[seed] Inserted ${users.length} users`);
  const byEmail = Object.fromEntries(users.map((u) => [u.email, u]));
  return byEmail;
}

async function seedTickets(users) {
  const priya = users['priya.sharma@company.internal']._id;
  const jordan = users['jordan.lee@company.internal']._id;
  const marcus = users['marcus.webb@company.internal']._id;
  const elena = users['elena.vasquez@company.internal']._id;

  const ticketData = [
    {
      title: 'VPN drops every 20 minutes on macOS',
      description:
        'Employee reports corporate VPN disconnects after ~20 minutes of idle time on macOS Sonoma 14.5. Client version 3.2.1. Reproduced on wired and Wi‑Fi.',
      priority: 'High',
      status: 'In Progress',
      assignedTo: jordan,
      createdBy: priya,
      createdAt: daysAgo(5, 9, 14),
      updatedAt: daysAgo(1, 11, 2),
    },
    {
      title: 'Access denied to finance file share on fileserver',
      description:
        'User gets "access denied" opening \\\\fileserver\\finance since yesterday morning. Other shares work. Account was moved to Finance OU last week.',
      priority: 'Medium',
      status: 'Open',
      assignedTo: null,
      createdBy: marcus,
      createdAt: daysAgo(2, 14, 30),
      updatedAt: daysAgo(2, 14, 30),
    },
    {
      title: 'Outlook not syncing new emails on mobile',
      description:
        'iPhone Outlook app shows mail from two days ago only. Desktop Outlook is fine. User tried removing and re-adding the account.',
      priority: 'Medium',
      status: 'Open',
      assignedTo: priya,
      createdBy: elena,
      createdAt: daysAgo(1, 8, 45),
      updatedAt: daysAgo(1, 8, 45),
    },
    {
      title: 'Slack desktop notifications not appearing',
      description:
        'Windows 11 user stopped receiving Slack toast notifications after a Windows update. In-app unread badges still work. Do Not Disturb is off.',
      priority: 'Low',
      status: 'Open',
      assignedTo: marcus,
      createdBy: priya,
      createdAt: daysAgo(3, 16, 20),
      updatedAt: daysAgo(3, 16, 20),
    },
    {
      title: 'New hire laptop — Adobe Creative Cloud license missing',
      description:
        'Designer started Monday; laptop provisioned but Creative Cloud shows "no license available". HR confirmed role in onboarding ticket #ONB-2044.',
      priority: 'High',
      status: 'In Progress',
      assignedTo: elena,
      createdBy: jordan,
      createdAt: daysAgo(4, 10, 0),
      updatedAt: daysAgo(0, 9, 15),
    },
    {
      title: 'Printer queue stuck on 4th floor HP LaserJet',
      description:
        'Print jobs sit in queue with status "Error" for all users on FL4. Power-cycling the printer clears it briefly then jams again.',
      priority: 'Medium',
      status: 'Resolved',
      assignedTo: marcus,
      createdBy: priya,
      createdAt: daysAgo(7, 11, 0),
      updatedAt: daysAgo(3, 15, 30),
    },
    {
      title: 'External monitor flickering with USB-C dock',
      description:
        'Dell U2720Q flickers when connected through Caldigit TS4 dock. Direct HDMI to laptop is stable. Dock firmware is 7.2.3.',
      priority: 'Low',
      status: 'Resolved',
      assignedTo: jordan,
      createdBy: marcus,
      createdAt: daysAgo(10, 13, 10),
      updatedAt: daysAgo(4, 10, 0),
    },
    {
      title: 'Password reset link expires immediately',
      description:
        'User clicks self-service reset email within one minute but sees "link expired or invalid". Tried two browsers and incognito.',
      priority: 'High',
      status: 'Closed',
      assignedTo: priya,
      createdBy: elena,
      createdAt: daysAgo(14, 9, 0),
      updatedAt: daysAgo(12, 14, 0),
    },
    {
      title: 'Request second monitor for home office',
      description:
        'Engineer requesting a 27" monitor for WFH setup per equipment policy. Manager approval attached in onboarding form.',
      priority: 'Low',
      status: 'Closed',
      assignedTo: jordan,
      createdBy: marcus,
      createdAt: daysAgo(21, 10, 30),
      updatedAt: daysAgo(18, 16, 45),
    },
    {
      title: 'Duplicate: VPN drops every 20 minutes on macOS',
      description:
        'Same issue as existing VPN ticket — user submitted again via email intake. Closing as duplicate.',
      priority: 'Medium',
      status: 'Cancelled',
      assignedTo: null,
      createdBy: priya,
      createdAt: daysAgo(4, 17, 0),
      updatedAt: daysAgo(4, 17, 30),
    },
  ];

  const tickets = await Ticket.insertMany(ticketData);
  console.log(`[seed] Inserted ${tickets.length} tickets`);

  const statusCounts = tickets.reduce((acc, t) => {
    acc[t.status] = (acc[t.status] || 0) + 1;
    return acc;
  }, {});
  console.log('[seed] Tickets by status:', statusCounts);

  const byTitle = Object.fromEntries(tickets.map((t) => [t.title, t]));
  return { tickets, byTitle, users };
}

async function seedComments({ byTitle, users }) {
  const priya = users['priya.sharma@company.internal']._id;
  const jordan = users['jordan.lee@company.internal']._id;
  const marcus = users['marcus.webb@company.internal']._id;
  const elena = users['elena.vasquez@company.internal']._id;

  const vpn = byTitle['VPN drops every 20 minutes on macOS'];
  const printer = byTitle['Printer queue stuck on 4th floor HP LaserJet'];
  const password = byTitle['Password reset link expires immediately'];
  const adobe = byTitle['New hire laptop — Adobe Creative Cloud license missing'];
  const fileserver = byTitle['Access denied to finance file share on fileserver'];
  const closedMonitor = byTitle['Request second monitor for home office'];

  const commentData = [
    {
      ticketId: vpn._id,
      message: 'Reproduced on a loaner MacBook with the same client build. Logs uploaded to the ticket share.',
      createdBy: jordan,
      createdAt: daysAgo(4, 10, 0),
    },
    {
      ticketId: vpn._id,
      message: 'Asked user to disable split tunneling temporarily — waiting for confirmation after their next call.',
      createdBy: jordan,
      createdAt: daysAgo(3, 14, 30),
    },
    {
      ticketId: vpn._id,
      message: 'Vendor case #VC-88231 opened. They suspect idle timeout mismatch with our gateway profile.',
      createdBy: priya,
      createdAt: daysAgo(1, 11, 0),
    },
    {
      ticketId: printer._id,
      message: 'Cleared a stuck PCL6 job from the print server queue. Monitoring for recurrence.',
      createdBy: marcus,
      createdAt: daysAgo(5, 9, 0),
    },
    {
      ticketId: printer._id,
      message: 'Replaced USB cable between printer and network module — no errors in 48 hours. Marking resolved.',
      createdBy: marcus,
      createdAt: daysAgo(3, 15, 0),
    },
    {
      ticketId: password._id,
      message: 'Found clock skew on user laptop (5 min fast). Synced time via NTP; reset link worked on retest.',
      createdBy: priya,
      createdAt: daysAgo(13, 11, 30),
    },
    {
      ticketId: password._id,
      message: 'User confirmed successful login. Closing ticket.',
      createdBy: priya,
      createdAt: daysAgo(12, 14, 0),
    },
    {
      ticketId: adobe._id,
      message: 'License group in Adobe Admin Console was missing "Design-Standard". Added user — waiting for sync.',
      createdBy: elena,
      createdAt: daysAgo(1, 10, 0),
    },
    {
      ticketId: fileserver._id,
      message: 'Checked AD group membership — Finance-Share-RO not applied yet. Escalated to identity team.',
      createdBy: marcus,
      createdAt: daysAgo(1, 16, 0),
    },
    {
      ticketId: closedMonitor._id,
      message: 'Approved per policy. Monitor shipped — tracking in asset system.',
      createdBy: jordan,
      createdAt: daysAgo(19, 9, 0),
    },
  ];

  const comments = await Comment.insertMany(commentData);
  console.log(`[seed] Inserted ${comments.length} comments`);
  return comments;
}

async function main() {
  console.log('[seed] Starting database seed...');
  await connectDB();

  await clearCollections();
  const users = await seedUsers();
  const ticketResult = await seedTickets(users);
  await seedComments(ticketResult);

  const [userCount, ticketCount, commentCount] = await Promise.all([
    User.countDocuments(),
    Ticket.countDocuments(),
    Comment.countDocuments(),
  ]);

  console.log('[seed] Final counts:', { users: userCount, tickets: ticketCount, comments: commentCount });
  console.log('[seed] Seed complete.');
  await disconnectDB();
}

main().catch((err) => {
  console.error('[seed] Unexpected error:', err);
  process.exit(1);
});
