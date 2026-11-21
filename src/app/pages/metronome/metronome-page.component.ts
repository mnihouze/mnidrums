import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MetronomeComponent } from '../../components/metronome/metronome.component';
import { MetronomeBlocksComponent } from '../../components/metronome-blocks/metronome-blocks.component';
import { CymbalComponent } from '../../components/cymbal/cymbal.component';

@Component({
    selector: 'app-metronome-page',
    imports: [MetronomeComponent, MetronomeBlocksComponent, CymbalComponent],
    changeDetection: ChangeDetectionStrategy.Eager,
    templateUrl: './metronome-page.component.html',
    styleUrl: './metronome-page.component.scss'
})
export class MetronomePageComponent {}
