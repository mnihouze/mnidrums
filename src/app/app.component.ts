import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { PreferencesService } from './settings/preferences.service';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent } from './components/header/header.component';
import { FooterComponent } from './components/footer/footer.component';

@Component({
    selector: 'app-root',
    imports: [RouterOutlet, HeaderComponent, FooterComponent],
    templateUrl: './app.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'mnidrums-site';
  /** Applies the saved theme, text size and accessibility options from the first paint. */
  private readonly preferences = inject(PreferencesService);
}
