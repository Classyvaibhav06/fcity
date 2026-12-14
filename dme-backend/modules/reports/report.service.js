// modules/reports/report.service.js
import Report from './report.model.js';
import Block from './block.model.js';

export async function createReport(reporterId, { blogId, reportedUserId, reason, description }) {
  if (blogId) {
    const Blog = (await import('../blog/blog.model.js')).default;
    const blog = await Blog.findById(blogId).select('author').lean();
    if (!blog) {
      throw new Error('Reported blog not found');
    }
    if (reportedUserId && String(blog.author) !== String(reportedUserId)) {
      throw new Error('Reported user does not own this blog');
    }
    reportedUserId = reportedUserId || blog.author;
  }

  // Check if user already reported this blog
  const existingReport = await Report.findOne({
    reporter: reporterId,
    blog: blogId,
    status: 'pending'
  });

  if (existingReport) {
    throw new Error('You have already reported this blog');
  }

  const report = new Report({
    reporter: reporterId,
    reportedUser: reportedUserId,
    blog: blogId,
    reason,
    description
  });

  await report.save();
  return report;
}

export async function checkBlockStatus(blockerId, blockedId) {
  const block = await Block.findOne({
    blocker: blockerId,
    blocked: blockedId
  });

  return {
    blockedByMe: !!block
  };
}

export async function blockUser(blockerId, blockedId) {
  // Prevent self-blocking (normalize ObjectId/string comparison)
  if (String(blockerId) === String(blockedId)) {
    throw new Error('Cannot block yourself');
  }

  // Check if already blocked
  const existingBlock = await Block.findOne({
    blocker: blockerId,
    blocked: blockedId
  });

  if (existingBlock) {
    throw new Error('User already blocked');
  }

  const block = new Block({
    blocker: blockerId,
    blocked: blockedId
  });

  await block.save();
  return block;
}

export async function unblockUser(blockerId, blockedId) {
  const result = await Block.findOneAndDelete({
    blocker: blockerId,
    blocked: blockedId
  });

  if (!result) {
    throw new Error('Block not found');
  }

  return result;
}

export async function getUserReports(userId, status = 'pending') {
  const query = { status };
  if (userId) {
    query.reportedUser = userId;
  }
  return await Report.find(query)
    .populate('reporter', 'fullName username')
    .populate('reportedUser', 'fullName username')
    .populate('blog', 'title')
    .sort({ createdAt: -1 });
}

export async function updateReportStatus(reportId, status, adminId) {
  const report = await Report.findByIdAndUpdate(
    reportId,
    { status },
    { new: true }
  ).populate('reporter', 'name').populate('reportedUser', 'name').populate('blog', 'title');

  if (!report) {
    throw new Error('Report not found');
  }

  return report;
}