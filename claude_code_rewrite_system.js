const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');
const readline = require('readline');
// 自動生成機能は無効化 - Claude Codeが手動で作成
// const { generatePatterns, evaluatePatterns } = require('./dynamic_pattern_generator');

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

// データベースファイルを読み込む
function loadDatabase() {
    const dbPath = path.join(__dirname);
    
    console.log(`${colors.cyan}📚 データベース読み込み中...${colors.reset}`);
    
    const database = {
        experiences: fs.readFileSync(path.join(dbPath, '01_あぴ基本設定&体験談DB.md'), 'utf8'),
        tone: fs.readFileSync(path.join(dbPath, '02_あぴ口調データベース.md'), 'utf8'),
        empathyPhrases: fs.readFileSync(path.join(dbPath, '03_共感フレーズデータベース.md'), 'utf8'),
        dreams: fs.readFileSync(path.join(dbPath, '04_セミリタイア夢データベース.md'), 'utf8'),
        rules: fs.readFileSync(path.join(dbPath, '05_新規投稿作成ルール.md'), 'utf8'),
        openingCheck: fs.readFileSync(path.join(dbPath, '06_冒頭強化チェック.md'), 'utf8'),
        checklist: fs.readFileSync(path.join(dbPath, '07_リアリティチェック.md'), 'utf8')
    };
    
    console.log(`${colors.green}✅ データベース読み込み完了${colors.reset}`);
    return database;
}

// Claude Codeにリライトを依頼する表示
async function requestClaudeRewrite(originalPost, database) {
    console.log('\n' + '='.repeat(80));
    console.log(`${colors.bright}${colors.magenta}🤖 Claude Codeにリライトを依頼します${colors.reset}`);
    console.log('='.repeat(80));
    
    console.log(`\n${colors.yellow}📝 元投稿：${colors.reset}`);
    console.log(`${colors.bright}"${originalPost}"${colors.reset}`);
    
    console.log(`\n${colors.cyan}📚 利用可能なデータベース：${colors.reset}`);
    console.log('  • 01_あぴ基本設定&体験談DB.md');
    console.log('  • 02_あぴ口調データベース.md');
    console.log('  • 03_共感フレーズデータベース.md');
    console.log('  • 04_セミリタイア夢データベース.md');
    console.log('  • 05_新規投稿作成ルール.md');
    console.log('  • 06_冒頭強化チェック.md');
    console.log('  • 07_リアリティチェック.md');
    
    console.log(`\n${colors.bright}${colors.yellow}📖 データベース内容をClaude Codeに提供中...${colors.reset}`);
    console.log(`${colors.gray}※ Claude Codeはこれらのデータベースを参照して投稿を作成します${colors.reset}`);
    
    console.log(`\n${colors.bright}${colors.blue}【作成要件】${colors.reset}`);
    console.log('1. 29歳限界OL「あぴ」の視点・口調で3パターン作成');
    console.log('2. データベースの情報を活用');
    console.log('3. 冒頭強化チェックでフック力確認');
    console.log('4. リアリティチェックリストで品質確認');
    console.log('5. 各パターンは異なる切り口で');
    
    console.log(`\n${colors.bright}${colors.red}【超重要】元投稿は見ずに新規作成${colors.reset}`);
    console.log('🚫 元投稿に反応・感想・コメントは絶対禁止');
    console.log('🚫 「これ分かる」「当てはまる」「共感する」等は絶対NG');
    console.log('🚫 「○○って言葉がある」「○○という話を聞いた」等も禁止');
    
    console.log(`\n${colors.bright}${colors.green}【正しい作成方法】${colors.reset}`);
    console.log('✅ 元投稿と同じテーマで、あぴが自分の体験を語る');
    console.log('✅ 「私は○○で△△している」のように最初から語る');
    console.log('✅ あぴ自身の実体験として完全に新規作成');
    
    console.log('\n' + '='.repeat(80));
    console.log(`${colors.bright}${colors.cyan}📝 Claude Code作成指示${colors.reset}`);
    console.log('='.repeat(80));
    
    console.log(`\n${colors.bright}${colors.red}【重要】05_新規投稿作成ルール.md を必ず読み込んでください${colors.reset}`);
    console.log(`${colors.yellow}このファイルに全ての作成手順が記載されています！${colors.reset}`);
    
    console.log(`\n${colors.bright}${colors.cyan}📋 作成手順の概要：${colors.reset}`);
    console.log('1. 元投稿のテーマ分析（STEP 1）');
    console.log('2. 必要ファイルの読み込み（STEP 2）');
    console.log('3. 3パターン作成（STEP 3）');
    console.log('   - パターン1: 共感・現実認識型');
    console.log('   - パターン2: 具体例・メンタル重視型');
    console.log('   - パターン3: 成長・希望型');
    console.log('4. 冒頭強化（STEP 4 - オプション）');
    console.log('5. 品質確認（STEP 5）');
    
    console.log(`\n${colors.bright}${colors.green}✅ ルールに従って作成すれば、あぴらしい投稿が完成します！${colors.reset}`);
    
    console.log('\n' + '-'.repeat(80));
    console.log(`${colors.bright}${colors.green}⏳ Claude Codeが新規投稿を作成中...${colors.reset}`);
    console.log(`${colors.yellow}（上記の指示に従って3パターン作成してください）${colors.reset}`);
    console.log('-'.repeat(80) + '\n');
    
    console.log(`${colors.bright}${colors.cyan}📝 Claude Codeによる手動作成をお待ちしています...${colors.reset}`);
    console.log(`${colors.yellow}上記のルールに従って3パターン + 読者向け版を作成してください${colors.reset}`);
    console.log(`${colors.green}作成完了後は save_results.js で結果を保存します${colors.reset}`);
    
    // 手動作成のため、ここで停止
    return null;
}

// スプレッドシートから未処理データを取得
async function getUnprocessedPost() {
    try {
        const credentials = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_FILE, 'utf8'));
        const auth = new google.auth.GoogleAuth({
            credentials: credentials,
            scopes: ['https://www.googleapis.com/auth/spreadsheets']
        });
        
        const sheets = google.sheets({ version: 'v4', auth });
        
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: `${INPUT_SHEET_NAME}!A:B`,
        });
        
        const rows = response.data.values || [];
        
        // 未処理の投稿を探す（上から順番）
        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            const originalPost = row[0] || '';
            const status = row[1] || '';
            
            // 空行または既に完了している投稿をスキップ
            if (originalPost && status !== '完了' && status !== '処理済み') {
                return {
                    rowIndex: i + 1,
                    originalPost: originalPost,
                    status: status || '未処理'
                };
            }
        }
        
        // 全て完了していたら2周目開始
        console.log(`${colors.yellow}🔄 全投稿完了！2周目を開始します${colors.reset}`);
        await resetAllStatus();
        return await getUnprocessedPost();
        
    } catch (error) {
        console.error(`${colors.red}❌ スプレッドシート読み込みエラー: ${error.message}${colors.reset}`);
        return null;
    }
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
            bestPattern.score,               // D列: 評価スコア
            patterns.pattern1,               // E列: パターン1
            patterns.pattern2,               // F列: パターン2
            patterns.pattern3,               // G列: パターン3
            'あぴ版'                         // H列: バージョン識別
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
            '読者向け版'                     // H列: バージョン識別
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

// 全行のステータスをリセット
async function resetAllStatus() {
    try {
        const credentials = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_FILE, 'utf8'));
        const auth = new google.auth.GoogleAuth({
            credentials: credentials,
            scopes: ['https://www.googleapis.com/auth/spreadsheets']
        });
        
        const sheets = google.sheets({ version: 'v4', auth });
        
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: `${INPUT_SHEET_NAME}!A:B`,
        });
        
        const rows = response.data.values || [];
        const resetData = [];
        
        for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            if (row[0]) {
                resetData.push([row[0], '未処理']);
            }
        }
        
        if (resetData.length > 0) {
            await sheets.spreadsheets.values.update({
                spreadsheetId: SPREADSHEET_ID,
                range: `${INPUT_SHEET_NAME}!A2:B${resetData.length + 1}`,
                valueInputOption: 'USER_ENTERED',
                resource: {
                    values: resetData
                }
            });
            
            console.log(`${colors.yellow}🔄 ${resetData.length}行のステータスをリセットしました${colors.reset}`);
        }
        
    } catch (error) {
        console.error(`${colors.red}❌ リセットエラー: ${error.message}${colors.reset}`);
    }
}

// 現在の処理状況をグローバルに保存
let currentProcessingData = null;

// 現在処理中の投稿情報を保存
function saveCurrentProcessingData(post) {
    currentProcessingData = {
        rowIndex: post.rowIndex,
        originalPost: post.originalPost,
        status: post.status
    };
    
    // 一時ファイルに保存（save_results.jsで使用）
    fs.writeFileSync(
        path.join(__dirname, 'current_processing.json'), 
        JSON.stringify(currentProcessingData, null, 2)
    );
}

// メイン処理
async function processRewrite() {
    console.log('\n' + '='.repeat(80));
    console.log(`${colors.bright}${colors.blue}🚀 あぴリライトシステム (Claude Code版) 起動${colors.reset}`);
    console.log('='.repeat(80) + '\n');
    
    // データベース読み込み
    const database = loadDatabase();
    
    // 未処理投稿を取得
    console.log(`${colors.cyan}📋 未処理投稿を取得中...${colors.reset}`);
    const post = await getUnprocessedPost();
    
    if (!post) {
        console.log(`${colors.yellow}✨ 処理する投稿がありません${colors.reset}`);
        return;
    }
    
    console.log(`${colors.green}📝 処理対象: 行${post.rowIndex}${colors.reset}`);
    
    // 現在の処理データを保存
    saveCurrentProcessingData(post);
    
    // Claude Codeに投稿作成を依頼
    const result = await requestClaudeRewrite(post.originalPost, database);
    
    console.log(`\n${colors.bright}${colors.blue}📋 処理対象の投稿情報：${colors.reset}`);
    console.log(`${colors.cyan}行番号: ${post.rowIndex}${colors.reset}`);
    console.log(`${colors.cyan}元投稿: "${post.originalPost}"${colors.reset}`);
    console.log(`${colors.cyan}現在のステータス: ${post.status}${colors.reset}`);
    
    console.log(`\n${colors.bright}${colors.green}✅ システムは待機状態です${colors.reset}`);
    console.log(`${colors.yellow}Claude Codeが投稿作成完了後、以下で保存してください：${colors.reset}`);
    console.log(`${colors.bright}node save_results.js${colors.reset}`);
    
    console.log(`\n${colors.blue}📊 スプレッドシート: https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}${colors.reset}`);
}

// スプレッドシートの初期設定
async function initializeSheets() {
    try {
        const credentials = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_FILE, 'utf8'));
        const auth = new google.auth.GoogleAuth({
            credentials: credentials,
            scopes: ['https://www.googleapis.com/auth/spreadsheets']
        });
        
        const sheets = google.sheets({ version: 'v4', auth });
        
        // 入力シートのヘッダー
        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID,
            range: `${INPUT_SHEET_NAME}!A1:B1`,
            valueInputOption: 'USER_ENTERED',
            resource: {
                values: [['元投稿', 'ステータス']]
            }
        });
        
        // 出力シートのヘッダー
        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID,
            range: `${OUTPUT_SHEET_NAME}!A1:H1`,
            valueInputOption: 'USER_ENTERED',
            resource: {
                values: [['元投稿', '選択されたベストパターン/読者向け版', '選択理由/バージョン名', '評価スコア', 'パターン1', 'パターン2', 'パターン3', 'バージョン']]
            }
        });
        
        console.log(`${colors.green}✅ スプレッドシート初期化完了${colors.reset}`);
        console.log(`  • ${INPUT_SHEET_NAME}: 元投稿入力用`);
        console.log(`  • ${OUTPUT_SHEET_NAME}: リライト結果出力用`);
        
    } catch (error) {
        console.error(`${colors.red}❌ 初期化エラー: ${error.message}${colors.reset}`);
    }
}

// コマンドライン引数で実行モードを決定
if (require.main === module) {
    const args = process.argv.slice(2);
    
    if (args.includes('--init')) {
        // 初期化モード
        initializeSheets();
    } else if (args.includes('--help')) {
        // ヘルプ表示
        console.log('\n📖 あぴリライトシステム (Claude Code版) - 使い方\n');
        console.log('  node claude_code_rewrite_system.js        # 通常実行（1投稿処理）');
        console.log('  node claude_code_rewrite_system.js --init # スプレッドシート初期化');
        console.log('  node claude_code_rewrite_system.js --help # ヘルプ表示\n');
    } else {
        // 通常実行
        processRewrite();
    }
}

module.exports = {
    processRewrite,
    loadDatabase,
    requestClaudeRewrite,
    saveCurrentProcessingData
};