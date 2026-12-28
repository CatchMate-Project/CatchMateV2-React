// Firebase Cloud Messaging Service Worker
// Этот 파일은 빌드 후 루트(/firebase-messaging-sw.js)에서 접근 가능해야 하므로 public 폴더에 위치합니다.

importScripts('https://www.gstatic.com/firebasejs/10.8.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.1/firebase-messaging-compat.js');

// 주의: 서비스 워커는 일반 환경 변수(import.meta.env)에 접근할 수 없습니다.
// 따라서 아래 설정은 Firebase Console에서 확인한 실제 값으로 직접 하드코딩하거나, 
// 서버에서 동적으로 주입하는 방식을 써야 하지만, 보안상 민감한 키가 아니므로 하드코딩해도 무방합니다.
// TODO: Firebase Console의 설정 값으로 아래 객체를 채워주세요.
const firebaseConfig = {
  apiKey: "AIzaSyDyrUrDh5CyQR8wwLx7MsIxQcQJnMAXpRc",
  authDomain: "catchmate-8246a.firebaseapp.com",
  projectId: "catchmate-8246a",
  storageBucket: "catchmate-8246a.firebasestorage.app",
  messagingSenderId: "450513716821",
  appId: "1:450513716821:web:b1a2230d41d71a6e3cb6dc",
  measurementId: "G-96K2239E87"
};

try {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();

  // 백그라운드 메시지 수신 시 처리 로직
  messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Received background message ', payload);
    
    // 1. 알림 페이로드(notification)가 존재하면 브라우저가 자동으로 표시하므로 중복 방지를 위해 리턴합니다.
    if (payload.notification) {
      console.log('Notification payload present, browser will display automatically.');
      return;
    }

    // 2. 알림 페이로드 없이 data 필드만 있는 Data-only 메시지인 경우에만 수동으로 알림을 생성해 띄웁니다.
    console.log('Data-only message received, showing manual notification.');
    const notificationTitle = payload.data?.title || 'CatchMate 알림';
    const notificationOptions = {
      body: payload.data?.body || payload.data?.content || '새로운 알림이 도착했습니다.',
      icon: '/catchmate-logo.svg', // public 폴더의 로고 사용
      data: payload.data, // 클릭 시 이동할 URL 등을 담을 수 있음
    };

    self.registration.showNotification(notificationTitle, notificationOptions);
  });
} catch (error) {
  console.error("Firebase SW initialization failed:", error);
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  // 푸시 알림 클릭 시 특정 페이지로 이동하는 로직 (선택 사항)
  // if (event.notification.data?.url) {
  //   clients.openWindow(event.notification.data.url);
  // } else {
  //   clients.openWindow('/');
  // }
});