const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { body } = require('express-validator');

const User = require('../models/user.model');
const Society = require('../models/society.model');
const JoinRequest = require('../models/joinRequest.model');
const Notification = require('../models/notification.model');
const { generateToken } = require('../utils/token');
const { validate } = require('../middleware/validate.middleware');
const { protect } = require('../middleware/auth.middleware');
const { normalizeWing } = require('../utils/wings');

const router = express.Router();

const joinName = (firstName, lastName) => `${String(firstName || '').trim()} ${String(lastName || '').trim()}`.trim();

const sanitizeUser = (user) => ({
  id: user._id,
  firstName: user.firstName,
  lastName: user.lastName,
  fullName: user.fullName,
  email: user.email,
  role: user.role,
  phone: user.phone,
  userApprovalStatus: user.userApprovalStatus,
  memberships: user.memberships,
  managedSocieties: user.managedSocieties,
  managerApprovalStatus: user.managerApprovalStatus,
  managerWingAssignments: user.managerWingAssignments,
});

const getApprovedUserProfiles = (user) =>
  (user.memberships || [])
    .filter((membership) => membership.status === 'approved' && membership.society)
    .map((membership) => ({
      societyId: membership.society._id || membership.society,
      societyName: membership.society.name,
      societyCode: membership.society.inviteCode,
      wing: membership.wing,
    }));

const getUserApprovalMessage = async (user) => {
  const userApprovalStatus = user.userApprovalStatus || 'not_required';
  if (userApprovalStatus === 'rejected') {
    return 'Your signup request was rejected by manager.';
  }
  if (userApprovalStatus === 'pending') {
    return 'Your account is pending manager approval.';
  }

  const hasApprovedMembership = (user.memberships || []).some((membership) => membership.status === 'approved');
  if (userApprovalStatus === 'not_required' && !hasApprovedMembership) {
    const latestJoinRequest = await JoinRequest.findOne({ user: user._id }).sort({ createdAt: -1 });
    if (latestJoinRequest?.status === 'rejected') {
      return 'Your signup request was rejected by manager.';
    }
    return 'Your account is pending manager approval.';
  }

  return null;
};

const getManagerApprovalMessage = (user) => {
  const managerApprovalStatus = user.managerApprovalStatus || 'not_required';
  if (['pending', 'rejected'].includes(managerApprovalStatus)) {
    return managerApprovalStatus === 'rejected'
      ? 'Manager signup was rejected by admin.'
      : 'Manager account is pending admin approval.';
  }
  return null;
};

router.post(
  '/signup',
  [
    body('signupRole').optional().isIn(['user', 'manager']),
    body('firstName').isLength({ min: 2 }),
    body('lastName').isLength({ min: 2 }),
    body('email').isEmail(),
    body('password').isLength({ min: 6 }),
  ],
  validate,
  async (req, res) => {
    const { email, password } = req.body;
    const signupRole = String(req.body.signupRole || 'user').trim().toLowerCase();
    const firstName = String(req.body.firstName || '').trim();
    const lastName = String(req.body.lastName || '').trim();
    const fullName = joinName(firstName, lastName);
    const phone = String(req.body.phone || '').trim();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedPassword = String(password || '');
    const existingByEmail = await User.findOne({ email: normalizedEmail });

    if (signupRole === 'manager') {
      if (existingByEmail) {
        return res.status(409).json({ message: 'Email already registered.' });
      }

      const societyCode = String(req.body.societyCode || '').trim().toUpperCase();
      const managerSignupId = String(req.body.managerSignupId || '').trim().toUpperCase();
      if (!societyCode || !managerSignupId) {
        return res.status(400).json({ message: 'Society code and manager ID are required for manager signup.' });
      }

      const society = await Society.findOne({ inviteCode: societyCode, managerSignupId, isActive: true });
      if (!society) {
        return res.status(404).json({ message: 'Invalid society code or manager ID.' });
      }

      const passwordHash = await bcrypt.hash(normalizedPassword, 10);
      const user = await User.create({
        firstName,
        lastName,
        fullName,
        email: normalizedEmail,
        passwordHash,
        phone,
        role: 'manager',
        managerApprovalStatus: 'pending',
        managerRequestedSociety: society._id,
        managedSocieties: [society._id],
        managerWingAssignments: [{ society: society._id, wings: [] }],
      });

      return res.status(201).json({
        message: 'Manager signup submitted. Wait for admin approval before login.',
        user: sanitizeUser(user),
      });
    }

    const societyCode = String(req.body.societyCode || '').trim().toUpperCase();
    const wing = normalizeWing(req.body.wing);
    if (!societyCode || !wing) {
      return res.status(400).json({ message: 'Society code and wing are required for user signup.' });
    }

    const society = await Society.findOne({ inviteCode: societyCode, isActive: true });
    if (!society) {
      return res.status(404).json({ message: 'Invalid society code.' });
    }

    const managerIdsForWing = (society.wingAssignments || [])
      .filter((item) => item.wing === wing)
      .map((item) => item.manager?.toString());

    if (managerIdsForWing.length === 0) {
      return res.status(400).json({ message: `Wing ${wing} is not yet assigned to any manager.` });
    }

    if (existingByEmail && existingByEmail.role !== 'user') {
      return res.status(409).json({ message: 'Email is already registered with another role.' });
    }

    let user = existingByEmail && existingByEmail.role === 'user'
      ? existingByEmail
      : await User.findOne({ email: normalizedEmail, role: 'user' });
    if (user) {
      const passwordMatches = await bcrypt.compare(normalizedPassword, user.passwordHash);
      if (!passwordMatches) {
        return res.status(409).json({ message: 'Email already registered. Use the same password for additional society signup.' });
      }

      const existingPhone = String(user.phone || '').trim();
      const incomingPhone = String(phone || '').trim();
      if (existingPhone && existingPhone !== incomingPhone) {
        return res.status(409).json({ message: 'Use the same phone number registered with this email for additional society signup.' });
      }

      user.firstName = firstName;
      user.lastName = lastName;
      user.fullName = fullName;
      user.phone = existingPhone || incomingPhone;
    } else {
      const passwordHash = await bcrypt.hash(normalizedPassword, 10);
      user = await User.create({
        firstName,
        lastName,
        fullName,
        email: normalizedEmail,
        passwordHash,
        phone,
        role: 'user',
        userApprovalStatus: 'pending',
      });
    }

    const alreadyApprovedInSociety = (user.memberships || []).some(
      (membership) => membership.society.toString() === society._id.toString() && membership.status === 'approved'
    );
    if (alreadyApprovedInSociety) {
      return res.status(409).json({ message: 'You are already approved in this society.' });
    }

    const joinRequest = await JoinRequest.findOneAndUpdate(
      { user: user._id, society: society._id },
      {
        user: user._id,
        society: society._id,
        wing,
        name: fullName,
        phone,
        status: 'pending',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const hasApprovedMembership = (user.memberships || []).some((membership) => membership.status === 'approved');
    user.userApprovalStatus = hasApprovedMembership ? 'approved' : 'pending';
    await user.save();

    await Notification.insertMany(
      managerIdsForWing.map((managerId) => ({
        user: managerId,
        society: society._id,
        message: `${fullName} requested to join ${society.name} for wing ${wing}.`,
        type: 'join',
      }))
    );

    return res.status(201).json({
      message: 'Signup submitted. Login for this society will be available after manager approval.',
      user: sanitizeUser(user),
      joinRequest,
    });
  }
);

router.post(
  '/login',
  [body('email').isEmail(), body('password').notEmpty()],
  validate,
  async (req, res) => {
    const { email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedPassword = String(password || '');
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    if (user.role === 'user') {
      const userApprovalMessage = await getUserApprovalMessage(user);
      if (userApprovalMessage) {
        return res.status(403).json({ message: userApprovalMessage });
      }
    }

    const managerApprovalMessage = getManagerApprovalMessage(user);
    if (user.role === 'manager' && managerApprovalMessage) {
      return res.status(403).json({
        message: managerApprovalMessage,
      });
    }

    const matches = await bcrypt.compare(normalizedPassword, user.passwordHash);
    if (!matches) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    return res.json({
      token: generateToken(user._id.toString()),
      user: sanitizeUser(user),
    });
  }
);

router.get('/me', protect, async (req, res) => {
  const freshUser = await User.findById(req.user._id)
    .select('-passwordHash')
    .populate('memberships.society', 'name inviteCode')
    .populate('managerRequestedSociety', 'name inviteCode managerSignupId')
    .populate('managerWingAssignments.society', 'name inviteCode');

  if (!freshUser) {
    return res.status(401).json({ message: 'Unauthorized: invalid token user.' });
  }

  if (freshUser.role === 'user') {
    const userApprovalMessage = await getUserApprovalMessage(freshUser);
    if (userApprovalMessage) {
      return res.status(403).json({ message: userApprovalMessage });
    }
  }

  const managerApprovalMessage = getManagerApprovalMessage(freshUser);
  if (freshUser.role === 'manager' && managerApprovalMessage) {
    return res.status(403).json({ message: managerApprovalMessage });
  }

  return res.json(freshUser);
});

router.get('/profiles', protect, async (req, res) => {
  const freshUser = await User.findById(req.user._id)
    .select('-passwordHash')
    .populate('memberships.society', 'name inviteCode');

  if (!freshUser) {
    return res.status(401).json({ message: 'Unauthorized: invalid token user.' });
  }

  if (freshUser.role !== 'user') {
    return res.json({ profiles: [] });
  }

  return res.json({
    profiles: getApprovedUserProfiles(freshUser),
  });
});

router.post(
  '/forgot-password',
  [body('email').isEmail()],
  validate,
  async (req, res) => {
    const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.json({ message: 'If the account exists, a reset token was issued.' });
    }

    const rawToken = crypto.randomBytes(20).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.resetPasswordToken = tokenHash;
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();

    const responsePayload = {
      message: 'Reset token issued. Use it to set a new password.',
    };

    if (process.env.NODE_ENV !== 'production') {
      responsePayload.resetToken = rawToken;
    }

    return res.json(responsePayload);
  }
);

router.post(
  '/reset-password',
  [body('token').isLength({ min: 10 }), body('newPassword').isLength({ min: 6 })],
  validate,
  async (req, res) => {
    const rawToken = String(req.body.token || '').trim();
    const newPassword = String(req.body.newPassword || '');
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: tokenHash,
      resetPasswordExpires: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Reset token is invalid or expired.' });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.json({ message: 'Password reset successfully. Please login.' });
  }
);

router.post(
  '/change-password',
  protect,
  [body('currentPassword').notEmpty(), body('newPassword').isLength({ min: 6 })],
  validate,
  async (req, res) => {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const matches = await bcrypt.compare(String(currentPassword), user.passwordHash);
    if (!matches) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    await user.save();

    return res.json({ message: 'Password updated successfully.' });
  }
);

module.exports = router;
