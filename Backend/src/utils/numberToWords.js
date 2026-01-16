/**
 * Converts a number to words (Indian Numbering System / Sri Lankan Rupees)
 * Handles up to Crores/Millions.
 * @param {number} amount 
 * @returns {string}
 */
const numberToWords = (amount) => {
    if (amount === 0) return "Rupees Zero Only";

    const single = ["", "One ", "Two ", "Three ", "Four ", "Five ", "Six ", "Seven ", "Eight ", "Nine "];
    const double = ["Ten ", "Eleven ", "Twelve ", "Thirteen ", "Fourteen ", "Fifteen ", "Sixteen ", "Seventeen ", "Eighteen ", "Nineteen "];
    const tens = ["", "", "Twenty ", "Thirty ", "Forty ", "Fifty ", "Sixty ", "Seventy ", "Eighty ", "Ninety "];

    // Helper to convert 2 digit number
    const convertTwoDigits = (n) => {
        if (n < 10) return single[n];
        if (n < 20) return double[n - 10];
        const ten = Math.floor(n / 10);
        const rem = n % 10;
        return tens[ten] + single[rem];
    };

    let str = "";

    const whole = Math.floor(amount);
    const fraction = Math.round((amount - whole) * 100);

    // Crores (10,000,000)
    let n = whole;
    const crore = Math.floor(n / 10000000);
    n %= 10000000;
    if (crore > 0) str += convertTwoDigits(crore) + "Crore ";

    // Lakhs (100,000)
    const lakh = Math.floor(n / 100000);
    n %= 100000;
    if (lakh > 0) str += convertTwoDigits(lakh) + "Lakh ";

    // Thousands
    const thousand = Math.floor(n / 1000);
    n %= 1000;
    if (thousand > 0) str += convertTwoDigits(thousand) + "Thousand ";

    // Hundreds
    const hundred = Math.floor(n / 100);
    n %= 100;
    if (hundred > 0) str += single[hundred] + "Hundred ";

    if (n > 0) {
        if (str !== "") str += "and ";
        str += convertTwoDigits(n);
    }

    str = "Rupees " + str.trim();

    if (fraction > 0) {
        str += " and Cents " + convertTwoDigits(fraction).trim();
    }

    str += " Only";

    return str;
};

module.exports = numberToWords;
