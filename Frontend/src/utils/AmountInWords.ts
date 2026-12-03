export default function numberToWords(number: number): string {
    const units = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const scales = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];

    if (number === 0) return 'Zero Rupees Only';

    function convertChunk(n: number): string {
        if (n < 20) return units[n];
        if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? ' ' + units[n % 10] : '');
        return units[Math.floor(n / 100)] + ' Hundred' + (n % 100 !== 0 ? ' and ' + convertChunk(n % 100) : '');
    }

    let words = '';
    let scaleIndex = 0;

    // Split into integer and decimal parts
    const [integerPart, decimalPart] = number.toString().split('.');
    let intNum = parseInt(integerPart, 10);
    const decNum = decimalPart ? parseInt(decimalPart.padEnd(2, '0').slice(0, 2), 10) : 0;

    if (intNum === 0) words = 'Zero';

    while (intNum > 0) {
        const chunk = intNum % 1000;
        if (chunk !== 0) {
            const chunkText = convertChunk(chunk);
            words = chunkText + (scales[scaleIndex] ? ' ' + scales[scaleIndex] : '') + (words ? ' ' + words : '');
        }
        intNum = Math.floor(intNum / 1000);
        scaleIndex++;
    }

    words = words.trim() + ' Rupees';

    if (decNum > 0) {
        words += ' and ' + convertChunk(decNum) + ' Cents';
    }

    return words + ' Only';
}
