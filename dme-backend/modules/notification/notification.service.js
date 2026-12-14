// modules/notification/notification.service.js
import User from "../user/user.model.js";
import Payment from "../payment/payment.model.js";
import { sendNotificationEmail, sendPaymentSuccessEmail, sendQuizResultEmail, sendWeeklyDigestEmail } from "../../utils/email.js";
import { sendPushNotification, sendMulticastNotification } from "./firebase.service.js";

function maskPhone(phone) {
  if (!phone) return 'unknown';
  const s = String(phone);
  return s.length > 4 ? `${'*'.repeat(s.length - 4)}${s.slice(-4)}` : '****';
}

/**
 * Send quiz start reminder to all eligible users
 * @param {string} quizDate - Date in YYYY-MM-DD format
 */
export async function sendQuizReminderNotifications(quizDate) {
  try {
    // Find all users who have paid for today's quiz
    const eligibleUsers = await Payment.find({
      quizDate,
      status: "SUCCESS"
    }).populate('user', 'phone name fcmToken').select('user');

    if (eligibleUsers.length === 0) {
      console.log(`No eligible users found for quiz ${quizDate}`);
      return;
    }

    console.log(`Sending quiz reminders to ${eligibleUsers.length} eligible users`);

    // Send push notifications to users with FCM tokens
    const fcmTokens = eligibleUsers
      .map(p => p.user.fcmToken)
      .filter(token => token); // Remove null/undefined tokens

    if (fcmTokens.length > 0) {
      const pushResult = await sendMulticastNotification(
        fcmTokens,
        'Quiz Starting Soon!',
        `Your daily quiz for ${quizDate} starts in 30 minutes. Get ready!`,
        {
          type: 'quiz_reminder',
          quizDate,
          action: 'open_quiz'
        }
      );
      console.log(`Push notifications sent: ${pushResult.success} success, ${pushResult.failure} failures`);
    }

    // Send SMS notifications (existing logic)
    // TODO: Integrate SMS service for reminders

    // Send email notifications
    try {
      for (const payment of eligibleUsers) {
        const user = payment.user;
        if (user.email) {
          await sendNotificationEmail(
            user.email,
            'Quiz Reminder',
            `Dear ${user.name},\n\nYour daily quiz for ${quizDate} starts in 30 minutes at 8:00 PM IST.\n\nGet ready and good luck!\n\nBest regards,\nDaily Mind Education Team`
          );
        }
      }
    } catch (emailError) {
      console.error('Failed to send email reminders:', emailError);
    }

    return {
      success: true,
      recipients: eligibleUsers.length,
      pushSent: fcmTokens.length,
      quizDate
    };

  } catch (error) {
    console.error('Error sending quiz reminder notifications:', error);
    throw error;
  }
}

/**
 * Send payment success notification
 * @param {ObjectId} userId - User ID
 * @param {string} quizDate - Quiz date
 */
export async function sendPaymentSuccessNotification(userId, quizDate) {
  try {
    const user = await User.findById(userId).select('phone name email fcmToken');
    if (!user) return;

    console.log(`Sending payment success notification to ${maskPhone(user.phone)} for quiz ${quizDate}`);

    // Send push notification
    if (user.fcmToken) {
      await sendPushNotification(
        user.fcmToken,
        'Payment Successful! 🎉',
        'Your payment has been confirmed. You\'re now eligible for today\'s quiz.',
        {
          type: 'payment_success',
          quizDate,
          action: 'open_quiz'
        }
      );
    }

    // Send email notification
    if (user.email) {
      await sendPaymentSuccessEmail(user.email, user.name, quizDate, 5);
    }

    // TODO: Send SMS notification
    // await sendSMS(user.phone, `Payment confirmed! You're eligible for today's quiz at 8 PM IST.`);

    return { success: true, user: user.phone };
  } catch (error) {
    console.error('Error sending payment success notification:', error);
    throw error;
  }
}

/**
 * Send quiz completion notification with results
 * @param {ObjectId} userId - User ID
 * @param {Object} results - Quiz results
 */
export async function sendQuizCompletionNotification(userId, results) {
  try {
    const user = await User.findById(userId).select('phone name email fcmToken');
    if (!user) return;

    // Send push notification
    if (user.fcmToken) {
      await sendPushNotification(
        user.fcmToken,
        'Quiz Completed! 📊',
        `Your score: ${results.score}/50. Check rankings now!`,
        {
          type: 'quiz_completed',
          score: results.score,
          totalQuestions: 50,
          action: 'view_results'
        }
      );
    }

    // Send email notification
    if (user.email) {
      await sendQuizResultEmail(
        user.email,
        user.name,
        results.quizDate,
        results.score,
        results.rank,
        results.totalParticipants
      );
    }

    console.log(`Quiz completion notifications sent to ${maskPhone(user.phone)}: Score ${results.score}/50`);

    return { success: true, user: maskPhone(user.phone), score: results.score };
  } catch (error) {
    console.error('Error sending quiz completion notification:', error);
    throw error;
  }
}

/**
 * Send weekly digest notification to all active users
 */
export async function sendWeeklyDigestNotifications() {
  try {
    // Find users who participated in quizzes this week
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const activeUsers = await User.find({
      createdAt: { $gte: weekAgo },
      email: { $exists: true, $ne: null }
    }).select('name email fcmToken');

    console.log(`Sending weekly digest to ${activeUsers.length} active users`);

    const QuizAttempt = (await import('../quiz/quizAttempt.model.js')).default;

    // For each user, calculate real weekly stats from QuizAttempt
    for (const user of activeUsers) {
      try {
        const attempts = await QuizAttempt.find({
          user: user._id,
          answersSaved: true,
          counted: true,
          createdAt: { $gte: weekAgo }
        }).select('score').lean();

        const quizzesParticipated = attempts.length;
        if (quizzesParticipated === 0) continue;

        const averageScore = Math.round(
          attempts.reduce((sum, a) => sum + (a.score || 0), 0) / quizzesParticipated
        );
        const weekStats = {
          quizzesParticipated,
          averageScore,
          bestRank: null,
          improvement: 0
        };

        // Send email digest
        if (user.email) {
          await sendWeeklyDigestEmail(user.email, user.name, weekStats);
        }

        // Send push notification
        if (user.fcmToken) {
          await sendPushNotification(
            user.fcmToken,
            'Weekly Quiz Digest 📈',
            `This week: ${weekStats.quizzesParticipated} quizzes, avg score: ${weekStats.averageScore}/50`,
            {
              type: 'weekly_digest',
              quizzesParticipated: weekStats.quizzesParticipated,
              averageScore: weekStats.averageScore,
              action: 'view_stats'
            }
          );
        }
      } catch (userError) {
        console.error(`Failed to send digest to user ${user._id}:`, userError);
      }
    }

    return { success: true, recipients: activeUsers.length };
  } catch (error) {
    console.error('Error sending weekly digest notifications:', error);
    throw error;
  }
}

/**
 * Send streak milestone notification to user
 * @param {string} userId - User ID
 * @param {number} streakCount - Current streak count
 * @param {string} milestoneType - Type of milestone ('week', 'month', 'milestone')
 */
export async function sendStreakNotification(userId, streakCount, milestoneType) {
  try {
    const user = await User.findById(userId);
    if (!user || !user.fcmToken) return;

    let title, body;
    switch (milestoneType) {
      case 'week':
        title = '🎯 Weekly Streak Achievement!';
        body = `Amazing! You've maintained a ${streakCount}-day streak. Keep it up!`;
        break;
      case 'month':
        title = '🏆 Monthly Streak Champion!';
        body = `Incredible! ${streakCount} days in a row. You're unstoppable!`;
        break;
      case 'milestone':
        title = '⭐ Streak Milestone Reached!';
        body = `${streakCount} consecutive days! You're building great habits!`;
        break;
      default:
        title = '🔥 Streak Update!';
        body = `Current streak: ${streakCount} days. Keep going!`;
    }

    await sendPushNotification(user.fcmToken, title, body);
    console.log(`Streak notification sent to ${user.phoneNumber}: ${streakCount} days`);
  } catch (error) {
    console.error('Error sending streak notification:', error);
  }
}

/**
 * Send "Quiz is LIVE" notifications only to paid & eligible users
 * @param {string} quizDate - Date in YYYY-MM-DD format
 */
export async function sendQuizLiveNotifications(quizDate) {
  try {
    const paidPayments = await Payment.find({
      quizDate,
      status: "SUCCESS"
    }).populate('user', 'phone name email fcmToken').select('user');

    if (paidPayments.length === 0) {
      return { success: true, recipients: 0, pushSent: 0, quizDate };
    }

    const fcmTokens = paidPayments
      .map(p => p.user?.fcmToken)
      .filter(Boolean);

    if (fcmTokens.length > 0) {
      await sendMulticastNotification(
        fcmTokens,
        'Quiz is LIVE Now!',
        `Today's quiz (${quizDate}) is now LIVE! Join now to play.`,
        {
          type: 'quiz_live',
          quizDate,
          action: 'open_quiz'
        }
      );
    }

    for (const payment of paidPayments) {
      const user = payment.user;
      if (user?.email) {
        try {
          await sendNotificationEmail(
            user.email,
            'Quiz is LIVE Now!',
            `Dear ${user.name || 'Participant'},\n\nToday's quiz (${quizDate}) is now LIVE!\nOpen Daily Mind Education and join now.\n\nGood luck!\nDaily Mind Education Team`
          );
        } catch (emailErr) {
          console.error(`Failed to send live email to ${user.email}:`, emailErr.message);
        }
      }
    }

    return { success: true, recipients: paidPayments.length, pushSent: fcmTokens.length, quizDate };
  } catch (error) {
    console.error('Error sending quiz live notifications:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Notify only the Top 20 winners once quiz results are published
 * @param {string} quizDate - Date in YYYY-MM-DD format
 * @param {Array} winners - Top 20 winner documents
 */
export async function sendTop20WinnerNotifications(quizDate, winners = []) {
  try {
    const top20 = winners.slice(0, 20);
    if (top20.length === 0) {
      return { success: true, notified: 0, quizDate };
    }

    const userIds = top20.map(w => w.user?._id || w.user).filter(Boolean);
    const users = await User.find({ _id: { $in: userIds } }).select('name email phone fcmToken').lean();
    const userMap = new Map(users.map(u => [u._id.toString(), u]));

    let notified = 0;
    for (const w of top20) {
      const uid = (w.user?._id || w.user)?.toString();
      const user = uid ? userMap.get(uid) : null;
      if (!user) continue;

      if (user.fcmToken) {
        try {
          await sendPushNotification(
            user.fcmToken,
            `Congratulations! Top 20 Winner (#${w.rank})`,
            `You ranked #${w.rank} in the ${quizDate} quiz with a score of ${w.score}!`,
            {
              type: 'winner_announced',
              quizDate,
              rank: String(w.rank),
              score: String(w.score),
              action: 'view_winners'
            }
          );
        } catch (pushErr) {
          console.error(`Failed winner push to ${user._id}:`, pushErr.message);
        }
      }

      if (user.email) {
        try {
          await sendQuizResultEmail(
            user.email,
            user.name || 'Winner',
            quizDate,
            w.score,
            w.rank,
            top20.length
          );
        } catch (emailErr) {
          console.error(`Failed winner email to ${user.email}:`, emailErr.message);
        }
      }

      notified += 1;
    }

    return { success: true, notified, quizDate };
  } catch (error) {
    console.error('Error sending Top 20 winner notifications:', error);
    return { success: false, error: error.message };
  }
}