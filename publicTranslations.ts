import type { Language } from './translations';

type PublicCopy = {
  title: string; description: string; keyLabel: string; start: string;
  getKey: string; pricing: string; privacy: string; clearKey: string;
  historyNotice: string; historyError: string;
};

export const publicTranslations: Record<Language, PublicCopy> = {
  ja: {
    title: 'Gemini APIキーで始める',
    description: 'ご自身のGemini APIキーを入力してください。アプリ本体は無料です。利用するモデルとGoogleプロジェクトの設定に応じて、キーの所有者にAPI利用料金が発生します。',
    keyLabel: 'Gemini APIキー', start: 'このキーで始める', getKey: 'APIキーを取得', pricing: 'API料金を確認',
    privacy: 'キーはこのページのメモリ内だけに保持し、再読み込みで消去します。生成・解析・AI編集時は入力画像や指示をブラウザからGoogleのAPIへ直接送信します。',
    clearKey: 'キーを消去・変更',
    historyNotice: '生成画像と設定はこのブラウザ内に保存されます。共有端末では利用後に履歴を削除してください。ブラウザのデータ削除で消えるため、必要な画像はダウンロードしてください。',
    historyError: '端末内の履歴を読み込み・保存・削除できませんでした。生成結果はダウンロードして保管してください。',
  },
  en: {
    title: 'Start with your Gemini API key',
    description: 'Enter your own Gemini API key. The app is free. API charges may apply to the key owner depending on the model and Google project settings.',
    keyLabel: 'Gemini API key', start: 'Use this key', getKey: 'Get an API key', pricing: 'View API pricing',
    privacy: 'The key stays in memory for this page only and is cleared on reload. Generation, analysis and AI editing send your input images and instructions directly from your browser to Google’s API.',
    clearKey: 'Clear / change key',
    historyNotice: 'Generated images and settings are saved in this browser. Clear history after using a shared device. Download images you need to keep; clearing browser data removes history.',
    historyError: 'Could not read, save or delete local history. Download your generated images to keep them.',
  },
  ko: {
    title: 'Gemini API 키로 시작', description: '본인의 Gemini API 키를 입력하세요. 앱은 무료입니다. 모델과 Google 프로젝트 설정에 따라 키 소유자에게 API 이용 요금이 발생할 수 있습니다.',
    keyLabel: 'Gemini API 키', start: '이 키로 시작', getKey: 'API 키 발급', pricing: 'API 요금 확인',
    privacy: '키는 이 페이지의 메모리에만 보관하며 새로고침하면 삭제됩니다. 생성·분석·AI 편집 시 이미지와 지시문을 브라우저에서 Google API로 직접 전송합니다.', clearKey: '키 삭제 / 변경',
    historyNotice: '생성 이미지와 설정은 이 브라우저에 저장됩니다. 공유 기기에서는 사용 후 기록을 삭제하세요. 브라우저 데이터를 지우면 기록도 삭제되므로 필요한 이미지는 다운로드하세요.',
    historyError: '기록을 읽거나 저장 또는 삭제하지 못했습니다. 생성 이미지를 다운로드해 보관하세요.',
  },
  zh_CN: {
    title: '使用 Gemini API 密钥开始', description: '请输入您自己的 Gemini API 密钥。应用免费。根据模型和 Google 项目设置，密钥所有者可能需要支付 API 费用。',
    keyLabel: 'Gemini API 密钥', start: '使用此密钥', getKey: '获取 API 密钥', pricing: '查看 API 价格',
    privacy: '密钥仅保存在当前页面内存中，刷新后清除。生成、分析和 AI 编辑时，浏览器会将图片和指令直接发送至 Google API。', clearKey: '清除 / 更换密钥',
    historyNotice: '生成图片和设置保存在此浏览器中。使用共享设备后请清除历史记录。清除浏览器数据会删除记录，请下载需要保留的图片。',
    historyError: '无法读取、保存或删除本地历史记录。请下载并保存生成的图片。',
  },
  zh_TW: {
    title: '使用 Gemini API 金鑰開始', description: '請輸入您自己的 Gemini API 金鑰。應用程式免費。根據模型和 Google 專案設定，金鑰擁有者可能需要支付 API 費用。',
    keyLabel: 'Gemini API 金鑰', start: '使用此金鑰', getKey: '取得 API 金鑰', pricing: '查看 API 價格',
    privacy: '金鑰僅保存在目前頁面的記憶體中，重新整理後清除。生成、分析和 AI 編輯時，瀏覽器會將圖片和指令直接傳送至 Google API。', clearKey: '清除 / 更換金鑰',
    historyNotice: '生成圖片和設定儲存在此瀏覽器中。使用共用裝置後請清除歷史記錄。清除瀏覽器資料會刪除記錄，請下載需要保留的圖片。',
    historyError: '無法讀取、儲存或刪除本機歷史記錄。請下載並保存生成的圖片。',
  },
};
