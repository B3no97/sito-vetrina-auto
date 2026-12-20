import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { routes } from './app.routes';
import { it_IT, provideNzI18n } from 'ng-zorro-antd/i18n';
import { registerLocaleData } from '@angular/common';
import it from '@angular/common/locales/it';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideHttpClient, withFetch } from '@angular/common/http';

// ✅ Import icone Ant Design
import { NZ_ICONS } from 'ng-zorro-antd/icon';
import { 
  PhoneFill, 
  MailFill, 
  MessageFill,
  MenuOutline,
  CloseOutline,
  SearchOutline,
  CarOutline,
  RedoOutline,
  ArrowRightOutline,
  RightOutline,
  LeftOutline,
  FileTextOutline,
  PhoneOutline,
  PictureOutline,
  ZoomInOutline
} from '@ant-design/icons-angular/icons';

registerLocaleData(it);

// ✅ Array di icone da registrare
const icons = [
  PhoneFill,
  MailFill,
  MessageFill,
  MenuOutline,
  CloseOutline,
  SearchOutline,
  CarOutline,
  RedoOutline,
  ArrowRightOutline,
  RightOutline,
  LeftOutline,
  FileTextOutline,
  PhoneOutline,
  PictureOutline,
  ZoomInOutline
];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' })),
    provideNzI18n(it_IT), 
    provideAnimationsAsync(), 
    provideHttpClient(withFetch()),
    // Riusa l'HTML prerenderizzato invece di ricostruirlo all'avvio (meno lavoro sul thread principale, LCP e CLS migliori)
    provideClientHydration(withEventReplay()),
    { provide: NZ_ICONS, useValue: icons }  // ✅ Aggiungi questa riga
  ]
};
