
require("dotenv").config();

const sendEmail = require("./src/utils/emailService");

async function testEmail() {
  try {
    await sendEmail({
      to: process.env.EMAIL_USER,
      subject: "Pulse - Email Test",
      text: "Congratulations! Your Pulse email notification system is working.",
      html: `
        <h2>Pulse Email Test</h2>
        <p>Congratulations! Your email notification system is working.</p>
        <p>Pulse is ready to send monitoring alerts.</p>
      `,
    });

    console.log("Email test completed successfully!");
  } catch (error) {
    console.error("Email test failed:", error.message);
  }
}

testEmail();
