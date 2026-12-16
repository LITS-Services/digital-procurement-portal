import { ChangeDetectorRef, Component, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { ColumnMode, DatatableComponent, SelectionType } from '@swimlane/ngx-datatable';
import { AuthService } from 'app/shared/auth/auth.service';
import { FORM_IDS } from 'app/shared/permissions/form-ids';
import { PermissionService } from 'app/shared/permissions/permission.service';
import { CompanyService, UserQuery } from 'app/shared/services/Company.services';
import { LookupService } from 'app/shared/services/lookup.service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-employee-list',
  templateUrl: './employee-list.component.html',
  styleUrls: ['./employee-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class EmployeeListComponent implements OnInit {
  FORM_IDS = FORM_IDS;
  public SelectionType = SelectionType;
  public ColumnMode = ColumnMode;
  @ViewChild('datatable', { static: false }) datatable!: DatatableComponent;
  tenderingData: any[] = []; // Table data
  chkBoxSelected: any[] = [];
  loading = false;
  columns = [];
  isEditButtonDisabled = true;
  isAllSelected = false;

  datatableVisible: boolean = true;
  roles: any
  showFilterBar = false;
  selectedRoleLabel = 'All';
  roleTouched: boolean = false;

  query: UserQuery = {
    userId: null,
    entityId: null,
    roleId: null
  }

  constructor(
    private router: Router,
    private companyService: CompanyService,
    private authService: AuthService,
    private cdr: ChangeDetectorRef,
    private permissionService: PermissionService,
    private toastr: ToastrService,
    private lookupService: LookupService,
    private spinner: NgxSpinnerService
  ) { }

  onAutoResize(): void {
    this.datatableVisible = false;
    this.cdr.detectChanges(); // destroy

    requestAnimationFrame(() => {
      this.datatableVisible = true;
      this.cdr.detectChanges(); // recreate
    });
  }

  ngOnInit(): void {
    this.getProcurementUsers();
    this.loadRoles();

    // Table columns
    this.columns = [
      { prop: 'fullName', name: 'Full Name' },
      { prop: 'userName', name: 'Username' },
      { prop: 'email', name: 'Email' },
      { prop: 'phoneNumber', name: 'Phone' },
      { prop: 'status', name: 'Status' }
    ];
  }

  get isMobile(): boolean {
    return window.innerWidth <= 768;
  }

  // Fetch procurement users
  getProcurementUsers() {
    const loggedInUserId = localStorage.getItem('userId');
    const entityId = Number(localStorage.getItem('selectedCompanyId'));
    this.query.entityId = entityId ? +entityId : null;
    this.query.userId = loggedInUserId;
    this.loading = true;
    this.spinner.show();
    this.companyService.getProcurementUsers(this.query).subscribe({
      next: (res: any[]) => {
        this.tenderingData = [];

        if (res && res.length > 0) {
          this.tenderingData = res.map(u => ({
            id: u.id,
            fullName: u.fullName || '-',
            userName: u.userName || '-',
            email: u.email || '-',
            phoneNumber: u.phoneNumber || 'N/A',
            isDeleted: u.isDeleted,
            profilePicture: u.profilePicture || '',
            emailConfirmed: u.emailConfirmed || false,
            status: u.isDeleted ? 'Inactive' : 'Active'
          }));
        }

        this.loading = false;
        this.spinner.hide();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error fetching users:', err);
        this.loading = false;
        this.spinner.hide();
      }
    });
  }

  loadRoles() {
    this.lookupService.getProcurementRoles().subscribe({
      next: (data: any) => {
        this.roles = data;
      },
      error: (err) => {
        console.error('Error fetching Status:', err);
      }
    });
  }

  // Navigate back to dashboard
  homePage() {
    this.router.navigate(['/dashboard/dashboard1']);
  }

  // Sort table
  onSort(event) {
    const sort = event.sorts[0];
    const rows = [...this.tenderingData];
    rows.sort((a, b) =>
      (a[sort.prop] || '').toString().localeCompare((b[sort.prop] || '').toString()) * (sort.dir === 'desc' ? -1 : 1)
    );
    this.tenderingData = rows;
  }

  // Row selection
  customChkboxOnSelect({ selected }) {
    this.chkBoxSelected = [...selected];
    this.enableDisableButtons();
  }

  // Enable/disable top buttons
  enableDisableButtons() {
    const selectedCount = this.chkBoxSelected.length;
    this.isEditButtonDisabled = selectedCount !== 1;
    this.isAllSelected = this.tenderingData.length === selectedCount;
  }

  // Toggle select all
  toggleSelectAll(event: any) {
    if (event.target.checked) {
      this.chkBoxSelected = [...this.tenderingData];
    } else {
      this.chkBoxSelected = [];
    }
    this.enableDisableButtons();
  }

  // Navigate to register user page
  registerUser() {
    if(!this.permissionService.can(FORM_IDS.PROCUREMENT_USERS, 'write'))
      return;
    this.router.navigate(['/employee']);
    this.cdr.detectChanges();
  }

  // Edit button (top)
  editSelectedRow() {
    if(!this.permissionService.can(FORM_IDS.PROCUREMENT_USERS, 'write'))
      return;
    if (this.chkBoxSelected.length === 1) {
      const selectedUser = this.chkBoxSelected[0];
      this.router.navigate(['/employee'], { queryParams: { id: selectedUser.id } });
    } else {
      this.toastr.info('Please select a single user to edit.');
    }
  }
 
  toggleFilterBar() {
    this.showFilterBar = !this.showFilterBar;
  }

  onRoleChange(role: any) {
    if (role === 'All') {
      this.selectedRoleLabel = "All"
    }
    else {
      this.selectedRoleLabel = role?.description;
    }
    this.roleTouched = true;
    this.query.roleId = role?.stringId;
    this.getProcurementUsers();
  }
  
  private mapStatusKey(status: string): 'chip--success' | 'chip--pending' | 'chip--rejected' | 'chip--approved' | 'chip--draft' {
    const s = status?.toLowerCase();

    if (s === 'completed' || s === 'successful' || s === 'accepted'  || s === 'paid' || s === 'delivered' || s === 'active')
      return 'chip--success';

    if (s === 'rejected')
      return 'chip--rejected';

    if (s === 'draft')
      return 'chip--draft';

    if (s === 'pending for payment' || s === 'pending' || s === 'on hold' || s === 'inactive' || s === 'inprogress' || s === 'in progress' || s === 'sendback')  
      return 'chip--pending';

    if (s === 'approved for payment' || s === 'approved' || s === 'new' || s === 'awarded')
      return 'chip--approved';
  }
}