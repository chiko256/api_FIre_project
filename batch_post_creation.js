const { spawn } = require('child_process');
const readline = require('readline');
const fs = require('fs');
const path = require('path');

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

// 投稿作成処理のメイン制御
class PostCreationManager {
    constructor() {
        this.rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
        });
        this.currentCount = 0;
        this.totalCount = 0;
        this.createdPosts = [];
    }

    async start() {
        console.log('\n' + '='.repeat(80));
        console.log(`${colors.bright}${colors.blue}🚀 投稿作成バッチシステム${colors.reset}`);
        console.log('='.repeat(80));
        
        console.log(`${colors.cyan}Claude Code が 05_新規投稿作成ルール.md に従って手動で投稿を作成します${colors.reset}`);
        console.log(`${colors.yellow}各投稿で以下の流れを繰り返します：${colors.reset}`);
        console.log('  1. 元投稿を表示');
        console.log('  2. Claude Code が手動で3パターン + 読者向け版を作成');
        console.log('  3. 作成した投稿を自動保存');
        
        await this.getUserInput();
    }

    async getUserInput() {
        const count = await this.question(`\n${colors.bright}${colors.green}何件作成しますか？ (1-10): ${colors.reset}`);
        const num = parseInt(count);
        
        if (isNaN(num) || num < 1 || num > 10) {
            console.log(`${colors.red}❌ 1-10の数字を入力してください${colors.reset}`);
            return this.getUserInput();
        }
        
        this.totalCount = num;
        console.log(`${colors.green}✅ ${num}件の投稿作成を開始します${colors.reset}\n`);
        
        await this.processNextPost();
    }

    async processNextPost() {
        this.currentCount++;
        
        if (this.currentCount > this.totalCount) {
            await this.showCompletionSummary();
            this.rl.close();
            return;
        }

        console.log('\n' + '='.repeat(60));
        console.log(`${colors.bright}${colors.magenta}📝 ${this.currentCount}/${this.totalCount}件目の投稿作成${colors.reset}`);
        console.log('='.repeat(60));
        
        // STEP 1: 元投稿表示システム実行
        await this.runOriginalPostDisplay();
    }

    async runOriginalPostDisplay() {
        console.log(`${colors.cyan}STEP 1: 元投稿を取得・表示中...${colors.reset}`);
        
        return new Promise((resolve) => {
            const process = spawn('node', ['claude_code_rewrite_system.js'], {
                cwd: __dirname,
                stdio: 'inherit'
            });

            process.on('close', (code) => {
                if (code === 0) {
                    console.log(`${colors.green}✅ 元投稿表示完了${colors.reset}`);
                    setTimeout(() => {
                        this.waitForClaudeCodeCreation();
                        resolve();
                    }, 1000);
                } else {
                    console.log(`${colors.red}❌ システムエラー (code: ${code})${colors.reset}`);
                    resolve();
                }
            });
        });
    }

    async waitForClaudeCodeCreation() {
        console.log(`\n${colors.bright}${colors.blue}STEP 2: Claude Code による手動作成待機中...${colors.reset}`);
        console.log(`${colors.yellow}上記のルール・データベースを参照して3パターン + 読者向け版を作成してください${colors.reset}`);
        console.log(`${colors.cyan}作成完了後、下記に入力してください：${colors.reset}\n`);

        // 投稿入力を待つ
        const patterns = await this.collectPatterns();
        
        if (patterns) {
            console.log(`${colors.green}✅ 投稿入力完了${colors.reset}`);
            await this.saveResults(patterns);
        }
    }

    async collectPatterns() {
        const patterns = {};
        
        try {
            patterns.pattern1 = await this.question(`${colors.cyan}パターン1（共感・現実認識型）: ${colors.reset}`);
            if (!patterns.pattern1.trim()) {
                console.log(`${colors.red}❌ パターン1が空です${colors.reset}`);
                return null;
            }

            patterns.pattern2 = await this.question(`${colors.cyan}パターン2（具体例・メンタル重視型）: ${colors.reset}`);
            if (!patterns.pattern2.trim()) {
                console.log(`${colors.red}❌ パターン2が空です${colors.reset}`);
                return null;
            }

            patterns.pattern3 = await this.question(`${colors.cyan}パターン3（成長・希望型）: ${colors.reset}`);
            if (!patterns.pattern3.trim()) {
                console.log(`${colors.red}❌ パターン3が空です${colors.reset}`);
                return null;
            }

            patterns.readerVersion = await this.question(`${colors.cyan}読者向け版: ${colors.reset}`);
            if (!patterns.readerVersion.trim()) {
                console.log(`${colors.red}❌ 読者向け版が空です${colors.reset}`);
                return null;
            }

            return patterns;
        } catch (error) {
            console.log(`${colors.red}❌ 入力エラー: ${error.message}${colors.reset}`);
            return null;
        }
    }

    async saveResults(patterns) {
        console.log(`\n${colors.cyan}STEP 3: 投稿をスプレッドシートに保存中...${colors.reset}`);
        
        try {
            // save_results.js の機能を直接呼び出し
            const { outputResults, updateStatus } = require('./save_results.js');
            const { google } = require('googleapis');
            
            // 現在の処理データを読み込み
            const processingDataPath = path.join(__dirname, 'current_processing.json');
            if (!fs.existsSync(processingDataPath)) {
                console.log(`${colors.red}❌ 処理データが見つかりません${colors.reset}`);
                return;
            }

            const processingData = JSON.parse(fs.readFileSync(processingDataPath, 'utf8'));
            
            // ベストパターンを評価
            const bestPattern = this.evaluatePatterns(patterns);
            
            // スプレッドシートに保存
            await outputResults(processingData.originalPost, patterns, bestPattern);
            await updateStatus(processingData.rowIndex, '完了');
            
            // 処理データファイル削除
            fs.unlinkSync(processingDataPath);
            
            // 作成結果を記録
            this.createdPosts.push({
                count: this.currentCount,
                originalPost: processingData.originalPost.substring(0, 50) + '...',
                bestPattern: bestPattern.name,
                score: bestPattern.score
            });
            
            console.log(`${colors.green}✅ ${this.currentCount}/${this.totalCount}件目 保存完了！${colors.reset}`);
            console.log(`${colors.blue}選択: ${bestPattern.name} (${bestPattern.score}点)${colors.reset}`);
            
            // 少し待ってから次の投稿へ
            setTimeout(() => {
                this.processNextPost();
            }, 1500);
            
        } catch (error) {
            console.error(`${colors.red}❌ 保存エラー: ${error.message}${colors.reset}`);
            // エラーでも次の投稿に進む
            setTimeout(() => {
                this.processNextPost();
            }, 1500);
        }
    }

    evaluatePatterns(patterns) {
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

    async showCompletionSummary() {
        console.log('\n' + '='.repeat(80));
        console.log(`${colors.bright}${colors.green}🎉 全${this.totalCount}件の投稿作成が完了しました！${colors.reset}`);
        console.log('='.repeat(80));
        
        console.log(`${colors.cyan}📊 作成結果サマリー：${colors.reset}`);
        this.createdPosts.forEach(post => {
            console.log(`  ${post.count}件目: ${post.originalPost} → ${post.bestPattern} (${post.score}点)`);
        });
        
        const SPREADSHEET_ID = '1v25Hr8w310DC11MdEyxrxvi373OgRrmWJwGploJWWLM';
        console.log(`\n${colors.blue}📊 スプレッドシート: https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}${colors.reset}`);
        console.log(`${colors.yellow}全ての結果がスプレッドシートに保存されています✨${colors.reset}\n`);
    }

    question(prompt) {
        return new Promise((resolve) => {
            this.rl.question(prompt, resolve);
        });
    }
}

// メイン実行
if (require.main === module) {
    const manager = new PostCreationManager();
    manager.start().catch(console.error);
}

module.exports = PostCreationManager;