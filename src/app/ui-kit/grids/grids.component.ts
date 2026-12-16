import { Component, ChangeDetectionStrategy } from '@angular/core';
import { HighlightService } from 'app/shared/services/highlight.service';

@Component({
    selector: 'app-grids',
    templateUrl: './grids.component.html',
    styleUrls: ['./grids.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})

export class GridsComponent {

    highlighted: boolean = false;

    constructor(private highlightService: HighlightService) { }
  
  
    ngAfterViewChecked() {
      this.highlightService.highlightAll();
    }
}