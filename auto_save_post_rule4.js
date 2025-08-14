const { outputResults, updateStatus, evaluatePatterns } = require('./save_results.js');
const fs = require('fs');
const path = require('path');

// 現在の処理データを読み込み
const processingDataPath = path.join(__dirname, 'current_processing.json');
if (!fs.existsSync(processingDataPath)) {
    console.error('❌ 処理データが見つかりません');
    process.exit(1);
}

const processingData = JSON.parse(fs.readFileSync(processingDataPath, 'utf8'));

// 投稿パターン（新ルール「独り言感＋親しみやすさ強化」適用）
const patterns = {
    pattern1: "「仕事辞めたら？」って同僚に言われた時、複雑だった。優しさで言ってくれてるのは分かるけど、簡単に辞められたら苦労しない。お金の心配、転職の不安、家族のこと。1年前は「頑張るしかない」って思ってたけど、今は副業もあるから選択肢が増えた",
    pattern2: "去年、限界で泣いてる友達に「辞めちゃえば」って軽く言った過去の私を反省してる。その時は本当に救いの言葉のつもりだったけど、追い詰められてる人には「そんなこと分かってる」って響いたかも。今なら「大丈夫、あなたのペースで」って言いたい",
    pattern3: "昔は「仕事辞めるなんて甘え」って思ってたけど、副業で会社の給料と同じくらい稼げるようになってから「逃げ道があるって大事」って気づいた。辞めろって言うより、選択肢を増やす手伝いをしたい。あと3年で私もこの働き方から卒業予定",
    readerVersion: "「仕事辞めれば」って言葉、本当に辛い人には優しさとして届いてほしい。追い詰められてる時に責められるための言葉じゃない。みんな事情があって頑張ってるから、その人のペースを大切にしたいなって思う"
};

async function save() {
    try {
        // 新しい評価システムでベストパターン選択
        const bestPattern = evaluatePatterns(patterns);
        
        console.log('🎭 新ルール「独り言感＋親しみやすさ強化」適用結果:');
        console.log(`📊 ベストパターン: ${bestPattern.name}`);
        console.log(`📈 総合スコア: ${bestPattern.score}/100点`);
        
        if (bestPattern.details) {
            console.log('📋 詳細評価:');
            console.log(`  • 独り言感: ${bestPattern.details.独り言感}/30点`);
            console.log(`  • 成長ストーリー: ${bestPattern.details.成長ストーリー}/25点`);
            console.log(`  • 体験談具体性: ${bestPattern.details.体験談具体性}/20点`);
            console.log(`  • 親しみやすさ: ${bestPattern.details.親しみやすさ}/15点`);
            console.log(`  • あぴらしさ: ${bestPattern.details.あぴらしさ}/10点`);
        }
        
        // スプレッドシートに保存
        await outputResults(processingData.originalPost, patterns, bestPattern);
        
        // ステータス更新
        await updateStatus(processingData.rowIndex, '完了');
        
        // 処理データファイルを削除
        if (fs.existsSync(processingDataPath)) {
            fs.unlinkSync(processingDataPath);
        }
        
        console.log(`✅ 4/5件目 保存完了！（新ルール適用）`);
        
    } catch (error) {
        console.error(`❌ 保存エラー: ${error.message}`);
    }
}

save();