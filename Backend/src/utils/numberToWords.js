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

    const convertHundreds = (n) => {
        let str = "";
        if (n > 99) {
            str += single[Math.floor(n / 100)] + "Hundred ";
            n %= 100;
        }
        if (n > 19) {
            str += tens[Math.floor(n / 10)] + single[n % 10];
        } else if (n > 9) {
            str += double[n - 10];
        } else {
            str += single[n];
        }
        return str;
    };

    let str = "";

    // Split integer and fraction
    const whole = Math.floor(amount);
    const fraction = Math.round((amount - whole) * 100);

    let n = whole;

    // Billions
    if (n >= 1000000000) {
        str += convertHundreds(Math.floor(n / 1000000000)) + "Billion ";
        n %= 1000000000;
    }

    // Millions
    if (n >= 1000000) {
        str += convertHundreds(Math.floor(n / 1000000)) + "Million ";
        n %= 1000000;
    }

    // Thousands
    if (n >= 1000) {
        str += convertHundreds(Math.floor(n / 1000)) + "Thousand ";
        n %= 1000;
    }

    // Hundreds (remaining)
    if (n > 0) {
        str += convertHundreds(n);
    }

    str = "Rupees " + str.trim();

    if (fraction > 0) {
        let fracStr = convertHundreds(fraction).trim();
        str += " and Cents " + fracStr;
    } else {
        str += " Only";
    }

    return str;
};

module.exports = numberToWords;
