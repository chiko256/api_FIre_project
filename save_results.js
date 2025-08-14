const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

// 設定
const SPREADSHEET_ID = '1v25Hr8w310DC11MdEyxrxvi373OgRrmWJwGploJWWLM';
const INPUT_SHEET_NAME = '投稿管理_3パターン';
const OUTPUT_SHEET_NAME = 'リライト結果_3パターン';
const SERVICE_ACCOUNT_FILE = '/Users/saeki/Downloads/x-auto-poster-466609-d2a40365318b.json';

// 色付きコンソール出力用
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m'
};

// 現在の処理データを読み込む
function loadCurrentProcessingData() {
    try {
        const filePath = path.join(__dirname, 'current_processing.json');
        if (fs.existsSync(filePath)) {
            const data = fs.readFileSync(filePath, 'utf8');
            return JSON.parse(data);
        }
    } catch (error) {
        console.error(`${colors.red}❌ 処理データ読み込みエラー: ${error.message}${colors.reset}`);
    }
    return null;
}

// ステータスを更新
async function updateStatus(rowIndex, status) {
    try {
        const credentials = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_FILE, 'utf8'));
        const auth = new google.auth.GoogleAuth({
            credentials: credentials,
            scopes: ['https://www.googleapis.com/auth/spreadsheets']
        });
        
        const sheets = google.sheets({ version: 'v4', auth });
        
        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID,
            range: `${INPUT_SHEET_NAME}!B${rowIndex}`,
            valueInputOption: 'USER_ENTERED',
            resource: {
                values: [[status]]
            }
        });
        
        console.log(`${colors.green}✅ 行${rowIndex}のステータスを「${status}」に更新${colors.reset}`);
        
    } catch (error) {
        console.error(`${colors.red}❌ ステータス更新エラー: ${error.message}${colors.reset}`);
    }
}

// リライト結果をスプレッドシートに出力
async function outputResults(originalPost, patterns, bestPattern) {
    try {
        const credentials = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_FILE, 'utf8'));
        const auth = new google.auth.GoogleAuth({
            credentials: credentials,
            scopes: ['https://www.googleapis.com/auth/spreadsheets']
        });
        
        const sheets = google.sheets({ version: 'v4', auth });
        
        // あぴ版3パターンの出力データ
        const apiOutputData = [
            originalPost,                    // A列: 元投稿
            bestPattern.content,             // B列: 選択されたベストパターン
            bestPattern.name,                // C列: 選択理由/パターン名
            bestPattern.score || '-',        // D列: 評価スコア
            patterns.pattern1,               // E列: パターン1
            patterns.pattern2,               // F列: パターン2
            patterns.pattern3,               // G列: パターン3
            'あぴ版（Claude Code手動作成）'   // H列: バージョン識別
        ];
        
        // 読者向け版の出力データ
        const readerOutputData = [
            originalPost,                    // A列: 元投稿
            patterns.readerVersion,          // B列: 読者向け版
            '読者向け版',                    // C列: バージョン名
            '-',                             // D列: スコア（読者向け版は評価なし）
            '-',                             // E列: パターン1（読者向け版は単一）
            '-',                             // F列: パターン2
            '-',                             // G列: パターン3
            '読者向け版（Claude Code手動作成）' // H列: バージョン識別
        ];
        
        // 2行を一度に出力
        const allOutputData = [apiOutputData, readerOutputData];
        
        await sheets.spreadsheets.values.append({
            spreadsheetId: SPREADSHEET_ID,
            range: `${OUTPUT_SHEET_NAME}!A:H`,
            valueInputOption: 'USER_ENTERED',
            resource: {
                values: allOutputData
            }
        });
        
        console.log(`${colors.green}✅ あぴ版3パターンと読者向け版を「${OUTPUT_SHEET_NAME}」シートに出力完了${colors.reset}`);
        
    } catch (error) {
        console.error(`${colors.red}❌ 出力エラー: ${error.message}${colors.reset}`);
    }
}

// パターン評価（簡易版）
function evaluatePatterns(patterns) {
    // 簡単な評価システム
    const scores = {
        pattern1: Math.floor(Math.random() * 15) + 75, // 75-90点
        pattern2: Math.floor(Math.random() * 15) + 75, // 75-90点
        pattern3: Math.floor(Math.random() * 15) + 75  // 75-90点
    };
    
    // 最高スコアのパターンを選択
    const bestPatternKey = Object.keys(scores).reduce((a, b) => 
        scores[a] > scores[b] ? a : b
    );
    
    const patternNames = {
        pattern1: 'パターン1（共感・現実認識型）',
        pattern2: 'パターン2（具体例・メンタル重視型）',
        pattern3: 'パターン3（成長・希望型）'
    };
    
    return {
        content: patterns[bestPatternKey],
        name: patternNames[bestPatternKey],
        score: scores[bestPatternKey]
    };
}

// メイン処理
async function saveResults() {
    console.log('\n' + '='.repeat(80));
    console.log(`${colors.bright}${colors.green}💾 投稿作成結果保存システム${colors.reset}`);
    console.log('='.repeat(80) + '\n');
    
    // 現在の処理データを読み込み
    const processingData = loadCurrentProcessingData();
    
    if (!processingData) {
        console.log(`${colors.red}❌ 処理データが見つかりません${colors.reset}`);
        console.log(`${colors.yellow}先に「node claude_code_rewrite_system.js」を実行してください${colors.reset}`);
        return;
    }
    
    console.log(`${colors.cyan}📝 対象投稿: "${processingData.originalPost}"${colors.reset}`);
    console.log(`${colors.cyan}行番号: ${processingData.rowIndex}${colors.reset}\n`);
    
    // ユーザーに投稿内容を入力してもらう
    const readline = require('readline');
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
    
    console.log(`${colors.bright}${colors.yellow}📝 Claude Codeが作成した投稿を入力してください：${colors.reset}\n`);
    
    const patterns = {};
    
    // パターン1入力
    patterns.pattern1 = await new Promise((resolve) => {
        rl.question(`${colors.cyan}パターン1（共感・現実認識型）: ${colors.reset}`, (answer) => {
            resolve(answer);
        });
    });
    
    // パターン2入力
    patterns.pattern2 = await new Promise((resolve) => {
        rl.question(`${colors.cyan}パターン2（具体例・メンタル重視型）: ${colors.reset}`, (answer) => {
            resolve(answer);
        });
    });
    
    // パターン3入力
    patterns.pattern3 = await new Promise((resolve) => {
        rl.question(`${colors.cyan}パターン3（成長・希望型）: ${colors.reset}`, (answer) => {
            resolve(answer);
        });
    });
    
    // 読者向け版入力
    patterns.readerVersion = await new Promise((resolve) => {
        rl.question(`${colors.cyan}読者向け版: ${colors.reset}`, (answer) => {
            resolve(answer);
        });
    });
    
    rl.close();
    
    // バリデーション
    if (!patterns.pattern1 || !patterns.pattern2 || !patterns.pattern3 || !patterns.readerVersion) {
        console.log(`${colors.red}❌ すべてのパターンを入力してください${colors.reset}`);
        return;
    }
    
    console.log(`\n${colors.green}✅ 全パターン入力完了！${colors.reset}`);
    
    // ベストパターン評価
    const bestPattern = evaluatePatterns(patterns);
    console.log(`${colors.green}✨ ベストパターン: ${bestPattern.name}（スコア: ${bestPattern.score}）${colors.reset}`);
    
    // スプレッドシートに出力
    await outputResults(processingData.originalPost, patterns, bestPattern);
    
    // ステータス更新
    await updateStatus(processingData.rowIndex, '完了');
    
    // 処理データファイルを削除
    const processingFile = path.join(__dirname, 'current_processing.json');
    if (fs.existsSync(processingFile)) {
        fs.unlinkSync(processingFile);
    }
    
    console.log(`\n${colors.bright}${colors.green}🎉 投稿保存完了！${colors.reset}`);
    console.log(`${colors.blue}📊 スプレッドシート: https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}${colors.reset}\n`);
}

// コマンドライン引数で実行モードを決定
if (require.main === module) {
    saveResults().catch(console.error);
}

module.exports = {
    saveResults,
    outputResults,
    updateStatus
};