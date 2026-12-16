import { Component, Input, OnInit, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-rfq-comments',
  templateUrl: './rfq-comments.component.html',
  styleUrls: ['./rfq-comments.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class RfqCommentsComponent implements OnInit {

  @Input() vendorsData: any
  @Input() data: any;
  @Input() viewMode: boolean = false;
  selectedVendor: any
  constructor() { }

  ngOnInit(): void {
    console.log("vendord",this.vendorsData )

  }

  selectVendor(vendor: any) {
  this.selectedVendor = vendor;
  }

}
