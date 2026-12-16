import { Component, ChangeDetectionStrategy } from '@angular/core';

@Component({
    selector: 'app-dropdowns',
    templateUrl: './dropdowns.component.html',
    styleUrls: ['./dropdowns.component.scss'],
    changeDetection: ChangeDetectionStrategy.Eager,
    standalone: false
})

export class DropdownsComponent {
    myDrop: any;
    myDrop1: any;
}