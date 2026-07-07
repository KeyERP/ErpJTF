const fs = require('fs');
const readline = require('readline');
const transcriptPath = 'C:/Users/Suthan/.gemini/antigravity-ide/brain/c37c6b77-8081-4c3e-84db-9faf158b63d9/.system_generated/logs/transcript_full.jsonl';
const fileStream = fs.createReadStream(transcriptPath);
const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

let allLines = [];

rl.on('line', (line) => {
    if (line.includes('DocumentViewerModal.tsx') && line.includes('"output":')) {
        try {
            const data = JSON.parse(line);
            if (data.tool_responses) {
                for (let r of data.tool_responses) {
                    if (r.tool_response && r.tool_response.output && r.tool_response.output.includes('Total Lines: 1208')) {
                        console.log('Found tool response of length ' + r.tool_response.output.length);
                        const output = r.tool_response.output;
                        const lines = output.split('\n');
                        for (let textLine of lines) {
                            const match = textLine.match(/^(\d+): (.*)/);
                            if (match) {
                                const lineNum = parseInt(match[1]);
                                if (!allLines[lineNum]) {
                                    allLines[lineNum] = match[2];
                                }
                            }
                        }
                    }
                }
            }
        } catch (e) {
        }
    }
});

rl.on('close', () => {
    let content = '';
    for (let i = 1; i < allLines.length; i++) {
        content += (allLines[i] !== undefined ? allLines[i] : '') + '\n';
    }
    fs.writeFileSync('C:/ERP_Project/Frontend/src/components/DocumentViewerModal.tsx', content);
    console.log('Restored DocumentViewerModal.tsx with ' + allLines.length + ' lines.');
});
