const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

// 設定ファイル読み込み
let config;
try {
    config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
} catch (error) {
    console.error('❌ config.jsonが見つかりません。まず「node setup.js」を実行してください。');
    process.exit(1);
}

const SPREADSHEET_ID = config.spreadsheetId;
const INPUT_SHEET_NAME = config.inputSheetName;
const OUTPUT_SHEET_NAME = config.outputSheetName;
const SERVICE_ACCOUNT_FILE = config.serviceAccountFile;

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

// パターン評価（高度版）
function evaluatePatterns(patterns) {
    const patternNames = {
        pattern1: 'パターン1（共感・現実認識型）',
        pattern2: 'パターン2（具体例・メンタル重視型）',
        pattern3: 'パターン3（成長・希望型）'
    };
    
    const scores = {};
    
    // 各パターンを詳細評価
    Object.keys(patterns).forEach(key => {
        if (key !== 'readerVersion') {
            scores[key] = evaluatePattern(patterns[key], key);
        }
    });
    
    // 最高スコアのパターンを選択
    const bestPatternKey = Object.keys(scores).reduce((a, b) => 
        scores[a].total > scores[b].total ? a : b
    );
    
    return {
        content: patterns[bestPatternKey],
        name: patternNames[bestPatternKey],
        score: scores[bestPatternKey].total,
        details: scores[bestPatternKey].breakdown
    };
}

// 個別パターン評価関数
function evaluatePattern(text, patternType) {
    const breakdown = {};
    let total = 0;
    
    // 1. 独り言感・内省度（30点満点） - 最重要
    breakdown.独り言感 = evaluateMonologue(text);
    total += breakdown.独り言感;
    
    // 2. 時系列・成長ストーリー（25点満点） 
    breakdown.成長ストーリー = evaluateGrowthStory(text);
    total += breakdown.成長ストーリー;
    
    // 3. 具体的体験談（20点満点）
    breakdown.体験談具体性 = evaluateConcreteExperience(text);
    total += breakdown.体験談具体性;
    
    // 4. 温かい結び・親しみやすさ（15点満点）
    breakdown.親しみやすさ = evaluateWarmth(text);
    total += breakdown.親しみやすさ;
    
    // 5. あぴらしさ（10点満点） - 基本要件として軽く
    breakdown.あぴらしさ = evaluateApiBasic(text);
    total += breakdown.あぴらしさ;
    
    return {
        total: total,
        breakdown: breakdown
    };
}

// 1. 独り言感・内省度評価（30点満点） - 最重要
function evaluateMonologue(text) {
    let score = 0;
    
    // 独り言特有の語尾・表現（高配点）
    if (text.includes('なんだよなあ') || text.includes('だよなあ')) score += 10;
    if (text.includes('かもってこと') || text.includes('かもしれない')) score += 8;
    if (text.includes('って思う') || text.includes('って考えてた')) score += 6;
    if (text.includes('のかな') || text.includes('だろうな')) score += 5;
    
    // 内省的な表現
    if (text.includes('気づいたのは') || text.includes('分かったのは')) score += 8;
    if (text.includes('思えるようになった') || text.includes('感じるように')) score += 6;
    if (text.includes('ふと思った') || text.includes('しみじみ')) score += 4;
    
    // 心の声・本音感
    if (text.includes('内心') || text.includes('本当は') || text.includes('実は')) score += 5;
    if (text.includes('正直') || text.includes('心で') || text.includes('頭で')) score += 3;
    
    return Math.min(score, 30);
}

// 2. 時系列・成長ストーリー評価（25点満点）
function evaluateGrowthStory(text) {
    let score = 0;
    
    // 時系列表現（高配点）
    if (text.includes('年目の時') || text.includes('歳の時')) score += 10;
    if (text.includes('前なら') && text.includes('今は')) score += 10;
    if (text.includes('昔は') && text.includes('今')) score += 8;
    if (text.includes('その時') || text.includes('あの時')) score += 6;
    
    // 変化・成長の表現
    if (text.includes('気づいた') || text.includes('分かった')) score += 5;
    if (text.includes('変わった') || text.includes('なった')) score += 4;
    if (text.includes('できるようになった')) score += 3;
    
    // 具体的な期間
    if (text.match(/\d+年前|\d+ヶ月前|\d+週間前/)) score += 3;
    
    return Math.min(score, 25);
}

// 3. 具体的体験談評価（20点満点）
function evaluateConcreteExperience(text) {
    let score = 0;
    
    // 失敗・困難体験（高配点）
    if (text.includes('胃炎') || text.includes('倒れ') || text.includes('病気')) score += 8;
    if (text.includes('泣いてた') || text.includes('限界') || text.includes('メンタル')) score += 6;
    if (text.includes('失敗') || text.includes('うまくいかなかった')) score += 5;
    
    // 具体的な場面・数字
    if (text.match(/\d+時間|\d+回|\d+万円/)) score += 4;
    if (text.includes('上司') || text.includes('同僚') || text.includes('会社')) score += 3;
    if (text.includes('朝') || text.includes('夜') || text.includes('電車')) score += 2;
    
    // リアルな詳細
    if (text.includes('エクセル') || text.includes('資料') || text.includes('会議')) score += 2;
    if (text.includes('満員電車') || text.includes('残業') || text.includes('有給')) score += 1;
    
    return Math.min(score, 20);
}

// 4. 温かい結び・親しみやすさ評価（15点満点）
function evaluateWarmth(text) {
    let score = 0;
    
    // 温かい結びの表現（高配点）
    if (text.includes('もんだよね') || text.includes('ものだよね')) score += 8;
    if (text.includes('と思う') || text.includes('だと思う')) score += 6;
    if (text.includes('だよね') || text.includes('じゃない')) score += 5;
    
    // 共感・仲間意識
    if (text.includes('みんなも') || text.includes('同じような人')) score += 4;
    if (text.includes('きっと') || text.includes('案外')) score += 3;
    
    // 優しい表現
    if (text.includes('大丈夫') || text.includes('なんとかなる')) score += 2;
    if (text.includes('無理しなくて') || text.includes('休んで')) score += 2;
    
    return Math.min(score, 15);
}

// 5. あぴらしさ基本評価（10点満点） - 基本要件のみ
function evaluateApiBasic(text) {
    let score = 0;
    
    // 基本設定
    if (text.includes('副業') || text.includes('セミリタイア')) score += 4;
    if (text.includes('29歳') || text.includes('会社員') || text.includes('OL')) score += 3;
    if (text.includes('私') && text.includes('仕事')) score += 2;
    if (text.includes('会社') || text.includes('上司')) score += 1;
    
    return Math.min(score, 10);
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
    updateStatus,
    evaluatePatterns
};