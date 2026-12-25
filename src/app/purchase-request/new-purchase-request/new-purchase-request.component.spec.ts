import { CommonModule } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NgbModule } from '@ng-bootstrap/ng-bootstrap';
import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';
import { EMPTY } from 'rxjs';
import { PhoneNumberInputComponent } from 'app/shared/components/phone-number-input/phone-number-input.component';
import { CompanyService } from 'app/shared/services/Company.services';
import { DataSourceService } from 'app/shared/services/data-source.service';
import { LookupService } from 'app/shared/services/lookup.service';
import { PurchaseOrderService } from 'app/shared/services/purchase-order.service';
import { PurchaseRequestService } from 'app/shared/services/purchase-request-services/purchase-request.service';
import { WorkflowServiceService } from 'app/shared/services/WorkflowService/workflow-service.service';

import { NewPurchaseRequestComponent } from './new-purchase-request.component';

describe('NewPurchaseRequestComponent', () => {
  let component: NewPurchaseRequestComponent;
  let fixture: ComponentFixture<NewPurchaseRequestComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [NewPurchaseRequestComponent],
      imports: [CommonModule, ReactiveFormsModule, NgbModule, NgxDatatableModule, PhoneNumberInputComponent],
      providers: [
        { provide: ActivatedRoute, useValue: { queryParamMap: EMPTY } },
        { provide: CompanyService, useValue: { getAllCategories: () => EMPTY } },
        { provide: LookupService, useValue: {
          getAllAccounts: () => EMPTY,
          getAllUnitsOfMeasurement: () => EMPTY,
          getUomByItem: () => EMPTY
        } },
        ...[Router, PurchaseRequestService, ToastrService, WorkflowServiceService,
          NgxSpinnerService, DataSourceService, PurchaseOrderService].map(provide => ({ provide, useValue: {} }))
      ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(NewPurchaseRequestComponent);
    component = fixture.componentInstance;
    component.isNewForm = false;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  function input(name: string): HTMLInputElement {
    return fixture.nativeElement.querySelector('input[formControlName="' + name + '"]');
  }

  function enter(name: string, value: number) {
    const field = input(name);
    field.value = String(value);
    field.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  for (const amount of [null, 0, 400]) {
    it(`opens a budget of ${amount} and recalculates on quantity changes`, () => {
      const row = { itemId: 1, orderQuantity: 5, unitPrice: 100, unitCost: 88, amount };
      component.editRow(row, 0);
      fixture.detectChanges();
      expect(input('amount').valueAsNumber).toBe(amount === 400 ? 400 : 500);
      expect(input('amount').disabled).toBeFalse();
      enter('orderQuantity', 6);
      expect(input('amount').valueAsNumber).toBe(600);
      enter('amount', 450);
      expect(component.itemForm.get('amount')?.value).toBe(450);
      enter('orderQuantity', 5);
      expect(input('amount').valueAsNumber).toBe(500);
      expect(row.amount).toBe(amount);
    });
  }

  it('matches an unsaved line to its catalog ID and handles decimal prices', () => {
    component.allEntityItems = [{ id: 1, unitPrice: 100 }, { id: 2, unitPrice: 0.1 }];
    component.editRow({ itemId: 2, orderQuantity: 3, amount: 0 }, 0);
    expect(input('amount').valueAsNumber).toBe(0.3);
  });

  for (const unitPrice of [0, null]) {
    it(`preserves a manual budget when the price is ${unitPrice}`, () => {
      component.editRow({ itemId: 1, orderQuantity: 5, unitPrice, amount: 400 }, 0);
      enter('orderQuantity', 6);
      expect(input('amount').valueAsNumber).toBe(400);
    });
  }
});
