# Rol formu

Bu form yetişkinler içindir.

Form, yakın ilişkide hangi rolü tercih ettiğinizi sorar. Sorular iş diliyle yazılmıştır. Form iş performansını ölçmez.

Form cevapları hiçbir yere göndermez. Cevaplar yalnız açık sayfada durur.

## Dosyalar

- `detect.ts` karar motorunu ve cümleleri içerir.
- `detect.check.ts` kabul testlerini ve simülasyonu içerir.
- `src/DetectForm.tsx` form ekranını içerir.
- `KAYNAKLAR.md` kaynak dökümünü içerir.

## Çalıştırma

Önce paketleri kurun:

```bash
npm install
```

Sonra geliştirme sunucusunu başlatın:

```bash
npm run dev
```

Testleri şu komut çalıştırır:

```bash
node detect.check.ts
```

## Sınırlar

Cümleler özgün taslaktır. Form gerçek kişilerle sınanmadı. Sonuç bir tanı değildir.

## Lisans

Bu depo MIT lisansı ile yayımlanır. Lisans metni `LICENSE` dosyasındadır.

## İnternetsiz kullanım

Form ilk açılışta kendini cihaza kaydeder. Sonra form internet olmadan da açılır.

1. Formu bir kez internet varken açın.
2. Sayfa “Form bu cihaza kaydedildi.” yazısını gösterene kadar bekleyin.
3. Sonra formu internetsiz açabilirsiniz.

Cevaplar cihaza kaydedilmez. Sayfayı yenileyince form baştan başlar.

## İkonlar

İkonlar Phosphor Icons setindendir. Set MIT lisansı ile yayımlanır.
