import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-new-tendering-request',
  templateUrl: './new-tendering-request.component.html',
  styleUrls: ['./new-tendering-request.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class NewTenderingRequestComponent implements OnInit {

  constructor() { }

  ngOnInit(): void {
  }

}
