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

// 投稿パターン（新評価システムで判定）
const patterns = {
    pattern1: "会社でボロクソに言われても平気でいられる人って、きっと何か吹っ切れてるんだと思う。私も29歳になって「もうどうでもいいや」って思えた時から楽になった。プライド捨てて開き直ると、案外強くなれるもんだね。",
    pattern2: "2ヶ月前、上司に「使えない」って言われた時、なぜか笑えた私。その時やっと吹っ切れたんだと思う。副業の方が稼げてるし、もうこの会社でのプライドなんてどうでもいいって。心のスイッチが切り替わった瞬間だった。",
    pattern3: "副業収入が会社の給料と同じになった時、完全に吹っ切れた。「いつでも辞められる」って思うと、理不尽な上司も怖くない。プライド捨てて腹括ったら最強。あと3-4年で3500万円貯めてセミリタイアの計画も順調✨",
    readerVersion: "吹っ切れた人って本当に強いよね。辛いことがあっても、もう腹を括って「どうにでもなれ」って思えると楽になる。プライド捨てて開き直るのって、実は勇気がいるけど、その先に自由がある気がする。"
};

async function save() {
    try {
        // 新しい評価システムでベストパターン選択
        const bestPattern = evaluatePatterns(patterns);
        
        console.log('🔍 新評価システムによる詳細スコア:');
        console.log(`📊 ベストパターン: ${bestPattern.name}`);
        console.log(`📈 総合スコア: ${bestPattern.score}/100点`);
        
        if (bestPattern.details) {
            console.log('📋 詳細評価:');
            console.log(`  • あぴらしさ: ${bestPattern.details.apiらしさ}/30点`);
            console.log(`  • 共感度: ${bestPattern.details.共感度}/25点`);
            console.log(`  • 希望度: ${bestPattern.details.希望度}/20点`);
            console.log(`  • 自然さ: ${bestPattern.details.自然さ}/15点`);
            console.log(`  • 独自性: ${bestPattern.details.独自性}/10点`);
        }
        
        // スプレッドシートに保存
        await outputResults(processingData.originalPost, patterns, bestPattern);
        
        // ステータス更新
        await updateStatus(processingData.rowIndex, '完了');
        
        // 処理データファイルを削除
        if (fs.existsSync(processingDataPath)) {
            fs.unlinkSync(processingDataPath);
        }
        
        console.log(`✅ 2/2件目 保存完了！`);
        console.log('\n' + '='.repeat(80));
        console.log('🎉 全2件の投稿作成が完了しました！');
        console.log('='.repeat(80));
        console.log('📊 スプレッドシート: https://docs.google.com/spreadsheets/d/1v25Hr8w310DC11MdEyxrxvi373OgRrmWJwGploJWWLM');
        console.log('✨ 新しい高精度評価システムで最適なパターンを選択しています！\n');
        
    } catch (error) {
        console.error(`❌ 保存エラー: ${error.message}`);
    }
}

save();