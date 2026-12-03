const mailService = require('./Backend/src/utils/mail.service');

(async () => {
    console.log('--- Manual Mail Test ---');
    const email = 'info@viserp.io'; // Testing with their own email
    const otp = '999999';
    const result = await mailService.sendOTP(email, otp);
    if (result) {
        console.log('SUCCESS: Email sent successfully!');
    } else {
        console.log('ERROR: Email failed to send. Check the logs above.');
    }
    process.exit();
})();
