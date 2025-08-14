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
    pattern1: "毎朝「今日も頑張ろう」って笑顔で出社してるけど、内心は限界に近いことがある。エレベーターで同僚と会話してる時も心は別のこと考えてる。みんなも案外そうなのかもしれない。普通の顔してるだけで、本当は辛い人って多いんだろうなって思う",
    pattern2: "去年、ストレスで胃炎になった時、休職してる間に気づいた。「いつでも辞められる」って思うと、なぜか心が軽くなった。実際は辞めなかったけど、選択肢があるって分かるだけで職場の人に優しくなれた。逃げ道があると余裕ができるもんだなあ",
    pattern3: "昔は「会社辞めるなんて無責任」って思ってたけど、副業で会社の給料と同じくらい稼げるようになってから「無理して続ける必要ない」って思えるようになった。経済的な不安がなくなると、人にも優しくなれる。あと3年でセミリタイア予定だから今は穏やかでいられる",
    readerVersion: "辛い時でも普通の顔して頑張ってる人、本当にお疲れ様。いつでも辞められるって思うだけで心が軽くなることもある。選択肢があるって知ってるだけで、きっと今日をもう少し優しい気持ちで過ごせると思う"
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
        
        console.log(`✅ 5/5件目 保存完了！（新ルール適用）`);
        console.log('\n' + '='.repeat(80));
        console.log('🎉 全5件の投稿作成が完了しました！');
        console.log('🎭 新ルール「独り言感＋親しみやすさ強化」を全投稿に適用');
        console.log('='.repeat(80));
        console.log('📊 スプレッドシート: https://docs.google.com/spreadsheets/d/1v25Hr8w310DC11MdEyxrxvi373OgRrmWJwGploJWWLM');
        console.log('✨ 新しい高精度評価システム＋独り言感強化で最適なパターンを選択中！\n');
        
    } catch (error) {
        console.error(`❌ 保存エラー: ${error.message}`);
    }
}

save();