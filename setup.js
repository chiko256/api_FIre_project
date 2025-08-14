const readline = require('readline');
const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');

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

class SystemSetup {
    constructor() {
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
        this.config = {};
    }

    async start() {
        console.log('\n' + '='.repeat(80));
        console.log(`${colors.bright}${colors.blue}🚀 投稿作成システム 初回セットアップ${colors.reset}`);
        console.log('='.repeat(80));
        
        console.log(`${colors.cyan}このセットアップを完了すると、誰でもシステムを使用できるようになります${colors.reset}`);
        console.log(`${colors.yellow}必要な情報を順番に入力してください${colors.reset}\n`);

        try {
            await this.collectBasicInfo();
            await this.setupGoogleSheets();
            await this.createConfigFile();
            await this.updateSystemFiles();
            await this.showCompletionGuide();
        } catch (error) {
            console.error(`${colors.red}❌ セットアップエラー: ${error.message}${colors.reset}`);
        } finally {
            this.rl.close();
        }
    }

    async collectBasicInfo() {
        console.log(`${colors.bright}${colors.magenta}📋 基本情報の収集${colors.reset}`);
        
        this.config.userName = await this.question(`${colors.cyan}使用者名: ${colors.reset}`);
        
        console.log(`${colors.green}✅ 基本情報の収集完了${colors.reset}\n`);
    }

    async setupGoogleSheets() {
        console.log(`${colors.bright}${colors.magenta}📊 Google Sheets設定${colors.reset}`);
        
        // サービスアカウントファイルの設定
        console.log(`${colors.yellow}Google Cloud Consoleで作成したサービスアカウントのJSONファイルが必要です${colors.reset}`);
        console.log(`${colors.cyan}作成手順：${colors.reset}`);
        console.log('1. https://console.cloud.google.com/ にアクセス');
        console.log('2. 新しいプロジェクトを作成');
        console.log('3. Google Sheets API を有効化');
        console.log('4. サービスアカウントを作成してJSONキーをダウンロード');
        
        const serviceAccountPath = await this.question(`${colors.cyan}サービスアカウントJSONファイルの絶対パス: ${colors.reset}`);
        
        // ファイルの存在確認
        if (!fs.existsSync(serviceAccountPath)) {
            throw new Error(`サービスアカウントファイルが見つかりません: ${serviceAccountPath}`);
        }

        this.config.serviceAccountFile = serviceAccountPath;
        
        // スプレッドシートIDの設定
        console.log(`\n${colors.yellow}Google Sheetsスプレッドシートの準備${colors.reset}`);
        console.log('新しいスプレッドシートを作成するか、既存のものを使用するか選択してください');
        
        const createNew = await this.question(`${colors.cyan}新しいスプレッドシートを作成しますか？ (y/n): ${colors.reset}`);
        
        if (createNew.toLowerCase() === 'y') {
            await this.createNewSpreadsheet();
        } else {
            this.config.spreadsheetId = await this.question(`${colors.cyan}既存のスプレッドシートID: ${colors.reset}`);
        }
        
        console.log(`${colors.green}✅ Google Sheets設定完了${colors.reset}\n`);
    }

    async createNewSpreadsheet() {
        try {
            console.log(`${colors.yellow}新しいスプレッドシートを作成中...${colors.reset}`);
            
            // Google Sheets APIで新しいスプレッドシートを作成
            const credentials = JSON.parse(fs.readFileSync(this.config.serviceAccountFile, 'utf8'));
            const auth = new google.auth.GoogleAuth({
                credentials: credentials,
                scopes: ['https://www.googleapis.com/auth/spreadsheets']
            });
            
            const sheets = google.sheets({ version: 'v4', auth });
            
            // スプレッドシート作成
            const createResponse = await sheets.spreadsheets.create({
                resource: {
                    properties: {
                        title: `投稿管理システム_${this.config.userName}_${new Date().toISOString().split('T')[0]}`
                    },
                    sheets: [
                        {
                            properties: {
                                title: '投稿管理_3パターン'
                            }
                        },
                        {
                            properties: {
                                title: 'リライト結果_3パターン'
                            }
                        }
                    ]
                }
            });
            
            this.config.spreadsheetId = createResponse.data.spreadsheetId;
            
            // ヘッダー行を設定
            await this.setupSpreadsheetHeaders(sheets);
            
            console.log(`${colors.green}✅ 新しいスプレッドシートが作成されました${colors.reset}`);
            console.log(`${colors.blue}📊 スプレッドシート: https://docs.google.com/spreadsheets/d/${this.config.spreadsheetId}${colors.reset}`);
            
        } catch (error) {
            throw new Error(`スプレッドシート作成エラー: ${error.message}`);
        }
    }

    async setupSpreadsheetHeaders(sheets) {
        // 入力シートのヘッダー
        await sheets.spreadsheets.values.update({
            spreadsheetId: this.config.spreadsheetId,
            range: '投稿管理_3パターン!A1:B1',
            valueInputOption: 'USER_ENTERED',
            resource: {
                values: [['元投稿', 'ステータス']]
            }
        });
        
        // 出力シートのヘッダー
        await sheets.spreadsheets.values.update({
            spreadsheetId: this.config.spreadsheetId,
            range: 'リライト結果_3パターン!A1:H1',
            valueInputOption: 'USER_ENTERED',
            resource: {
                values: [['元投稿', '選択されたベストパターン/読者向け版', '選択理由/バージョン名', '評価スコア', 'パターン1', 'パターン2', 'パターン3', 'バージョン']]
            }
        });
    }

    async createConfigFile() {
        console.log(`${colors.bright}${colors.magenta}📝 設定ファイル作成${colors.reset}`);
        
        const configData = {
            userName: this.config.userName,
            spreadsheetId: this.config.spreadsheetId,
            serviceAccountFile: this.config.serviceAccountFile,
            inputSheetName: '投稿管理_3パターン',
            outputSheetName: 'リライト結果_3パターン',
            createdAt: new Date().toISOString()
        };
        
        // config.json作成
        fs.writeFileSync(
            path.join(__dirname, 'config.json'), 
            JSON.stringify(configData, null, 2)
        );
        
        console.log(`${colors.green}✅ 設定ファイル (config.json) が作成されました${colors.reset}\n`);
    }

    async updateSystemFiles() {
        console.log(`${colors.bright}${colors.magenta}⚙️ システムファイル更新${colors.reset}`);
        
        // 各システムファイルを設定ファイル対応に更新
        await this.updateFile('claude_code_rewrite_system.js');
        await this.updateFile('save_results.js');
        await this.updateFile('batch_post_creation.js');
        
        console.log(`${colors.green}✅ 全システムファイルが更新されました${colors.reset}\n`);
    }

    async updateFile(fileName) {
        const filePath = path.join(__dirname, fileName);
        let content = fs.readFileSync(filePath, 'utf8');
        
        // ハードコードされた設定を動的読み込みに変更
        content = content.replace(
            /const SPREADSHEET_ID = '[^']*';/,
            "const config = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));\nconst SPREADSHEET_ID = config.spreadsheetId;"
        );
        
        content = content.replace(
            /const SERVICE_ACCOUNT_FILE = '[^']*';/,
            "const SERVICE_ACCOUNT_FILE = config.serviceAccountFile;"
        );
        
        content = content.replace(
            /const INPUT_SHEET_NAME = '[^']*';/,
            "const INPUT_SHEET_NAME = config.inputSheetName;"
        );
        
        content = content.replace(
            /const OUTPUT_SHEET_NAME = '[^']*';/,
            "const OUTPUT_SHEET_NAME = config.outputSheetName;"
        );
        
        fs.writeFileSync(filePath, content);
        console.log(`${colors.cyan}  ✓ ${fileName} を更新${colors.reset}`);
    }

    async showCompletionGuide() {
        console.log('\n' + '='.repeat(80));
        console.log(`${colors.bright}${colors.green}🎉 セットアップ完了！${colors.reset}`);
        console.log('='.repeat(80));
        
        console.log(`${colors.cyan}📋 セットアップ結果：${colors.reset}`);
        console.log(`  使用者: ${this.config.userName}`);
        console.log(`  スプレッドシートID: ${this.config.spreadsheetId}`);
        console.log(`  認証ファイル: ${this.config.serviceAccountFile}`);
        
        console.log(`\n${colors.yellow}📊 作成されたスプレッドシート：${colors.reset}`);
        console.log(`${colors.blue}https://docs.google.com/spreadsheets/d/${this.config.spreadsheetId}${colors.reset}`);
        
        console.log(`\n${colors.bright}${colors.magenta}🚀 システムの使い方：${colors.reset}`);
        console.log(`${colors.green}1. スプレッドシートの「投稿管理_3パターン」シートに元投稿を入力${colors.reset}`);
        console.log(`${colors.green}2. ターミナルで「投稿作成」コマンドを実行${colors.reset}`);
        console.log(`${colors.green}3. 件数を指定してClaude Codeが投稿作成${colors.reset}`);
        console.log(`${colors.green}4. 結果は「リライト結果_3パターン」シートに自動保存${colors.reset}`);
        
        console.log(`\n${colors.bright}${colors.blue}✨ これで誰でもシステムを使用できます！${colors.reset}\n`);
    }

    question(prompt) {
        return new Promise((resolve) => {
            this.rl.question(prompt, resolve);
        });
    }
}

// メイン実行
if (require.main === module) {
    const setup = new SystemSetup();
    setup.start().catch(console.error);
}

module.exports = SystemSetup;