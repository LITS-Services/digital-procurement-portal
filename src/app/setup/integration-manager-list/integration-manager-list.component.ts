import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ColumnMode, DatatableComponent, SelectionType } from '@swimlane/ngx-datatable';
import { FORM_IDS } from 'app/shared/permissions/form-ids';
import { PermissionService } from 'app/shared/permissions/permission.service';
import { SystemService } from 'app/shared/services/system.service';
import { ToastrService } from 'ngx-toastr';
import { Subscription } from 'rxjs';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-integration-manager-list',
  templateUrl: './integration-manager-list.component.html',
  styleUrls: ['./integration-manager-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class IntegrationManagerListComponent implements OnInit, OnDestroy {
  @ViewChild('datatable') datatable?: DatatableComponent;
  FORM_IDS = FORM_IDS;
  public SelectionType = SelectionType;
  public ColumnMode = ColumnMode;

  rows: any[] = [];
  chkBoxSelected: any[] = [];
  columns = [
    { prop: 'name', name: 'Name' },
    { prop: 'code', name: 'Code' },
    { prop: 'integrationCode', name: 'Integration Code' },
    { prop: 'url', name: 'Endpoint URL' },
    { prop: 'intervalType', name: 'Interval Type' },
    { prop: 'interval', name: 'Interval' }
  ];

  loading = false;
  totalItems = 0;
  currentPage = 1;
  pageSize = 10;

  integrationId: number | null = null;
  isEditButtonDisabled = true;
  isDeleteButtonDisabled = true;
  isAllSelected = false;
  datatableVisible = true;

  showFilterBar = false;
  searchTerm = '';
  selectedIntegrationCode: string | null = null;
  selectedIntegrationCodeLabel = 'All';
  integrationTypeOptions: { code: string; description: string | null }[] = [];
  private searchTimer: any = null;
  private queryParamsSub?: Subscription;
  private hasLoadedInitialParams = false;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private systemService: SystemService,
    private toastr: ToastrService,
    private cdr: ChangeDetectorRef,
    private permissionService: PermissionService
  ) { }

  ngOnInit(): void {
    this.enableDisableButtons();
    this.loadIntegrationTypeOptions();

    // Restore page and filters the user had active before opening the form.
    this.queryParamsSub = this.route.queryParams.subscribe(params => {
      const page = Number(params?.page);
      const nextPage = page > 0 ? page : 1;
      const nextIntegrationCode = params?.integrationCode ? String(params.integrationCode) : null;
      const nextSearchTerm = params?.searchTerm ? String(params.searchTerm) : '';

      if (
        this.hasLoadedInitialParams &&
        nextPage === this.currentPage &&
        nextIntegrationCode === this.selectedIntegrationCode &&
        nextSearchTerm === (this.searchTerm?.trim() || '')
      ) {
        return;
      }

      this.hasLoadedInitialParams = true;
      this.currentPage = nextPage;
      this.selectedIntegrationCode = nextIntegrationCode;
      this.selectedIntegrationCodeLabel = nextIntegrationCode || 'All';
      this.searchTerm = nextSearchTerm;
      if (nextIntegrationCode || nextSearchTerm) {
        this.showFilterBar = true;
      }
      this.loadIntegrations();
    });
  }

  loadIntegrationTypeOptions(): void {
    this.systemService.getIntegrationTypeOptions().subscribe({
      next: (options) => {
        this.integrationTypeOptions = options || [];
        this.cdr.detectChanges();
      },
      error: () => {
        this.integrationTypeOptions = [];
      }
    });
  }

  ngOnDestroy(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }
    this.queryParamsSub?.unsubscribe();
  }

  toggleFilterBar(): void {
    this.showFilterBar = !this.showFilterBar;
  }

  onSearchChange(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTimer = setTimeout(() => {
      this.currentPage = 1;
      this.syncQueryParams();
      this.loadIntegrations();
    }, 400);
  }

  filterByIntegrationCode(code: string | null): void {
    this.selectedIntegrationCode = code;
    this.selectedIntegrationCodeLabel = code || 'All';
    this.currentPage = 1;
    this.syncQueryParams();
    this.loadIntegrations();
  }

  clearFilters(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTerm = '';
    this.selectedIntegrationCode = null;
    this.selectedIntegrationCodeLabel = 'All';
    this.currentPage = 1;
    this.showFilterBar = false;
    this.syncQueryParams();
    this.loadIntegrations();
  }

  get isMobile(): boolean {
    return window.innerWidth <= 768;
  }

  onAutoResize(): void {
    this.datatableVisible = false;
    this.cdr.detectChanges();
    requestAnimationFrame(() => {
      this.datatableVisible = true;
      this.cdr.detectChanges();
    });
  }

  loadIntegrations(): void {
    this.loading = true;
    this.systemService.getAllIntegrationManagers(
      this.currentPage,
      this.pageSize,
      this.selectedIntegrationCode,
      this.searchTerm?.trim() || null
    ).subscribe({
      next: (res) => {
        this.rows = res?.result || res?.items || [];
        this.totalItems = res?.totalItems ?? this.rows.length;
        this.chkBoxSelected = [];
        this.integrationId = null;
        this.enableDisableButtons();
        this.cdr.detectChanges();
        if (this.datatable) {
          this.datatable.offset = Math.max(this.currentPage - 1, 0);
          this.datatable.recalculate();
          this.cdr.detectChanges();
        }
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.toastr.error('Failed to load integrations.');
      }
    });
  }

  getStatusText(isActive: boolean): string {
    return isActive ? 'Active' : 'Inactive';
  }

  getStatusClass(isActive: boolean): string {
    return isActive ? 'chip chip--success' : 'chip chip--rejected';
  }

  onCreate(): void {
    if (!this.permissionService.can(FORM_IDS.INTEGRATION_MANAGER, 'write')) {
      return;
    }
    this.router.navigate(['/setup/integration-manager/form']);
  }

  onEdit(): void {
    if (!this.permissionService.can(FORM_IDS.INTEGRATION_MANAGER, 'write')) {
      return;
    }
    if (this.chkBoxSelected.length !== 1 || !this.integrationId) {
      this.toastr.info('Please select one record to update.');
      return;
    }

    this.router.navigate(['/setup/integration-manager/form'], {
      queryParams: {
        id: this.integrationId,
        ...this.buildListQueryParams()
      }
    });
  }

  onDelete(): void {
    if (!this.permissionService.can(FORM_IDS.INTEGRATION_MANAGER, 'delete')) {
      return;
    }
    if (this.chkBoxSelected.length !== 1 || !this.integrationId) {
      this.toastr.info('Please select one record to delete.');
      return;
    }

    Swal.fire({
      title: 'Delete Integration',
      text: 'This record will be removed permanently.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#3085d6',
      confirmButtonText: 'Yes, delete it'
    }).then((result) => {
      if (!result.isConfirmed || !this.integrationId) {
        return;
      }

      const modifiedBy = localStorage.getItem('userEmail') || localStorage.getItem('userName') || 'system';
      this.systemService.deleteIntegrationManager(this.integrationId, modifiedBy).subscribe({
        next: () => {
          Swal.fire('Deleted!', 'Integration deleted successfully.', 'success');
          this.loadIntegrations();
        },
        error: () => {
          this.toastr.error('Failed to delete integration.');
        }
      });
    });
  }

  customChkboxOnSelect({ selected }): void {
    this.chkBoxSelected = [...selected];
    this.integrationId = selected?.[0]?.id ?? null;
    this.enableDisableButtons();
  }

  toggleSelectAll(event: any): void {
    this.chkBoxSelected = event.target.checked ? [...this.rows] : [];
    this.integrationId = this.chkBoxSelected?.[0]?.id ?? null;
    this.enableDisableButtons();
  }

  enableDisableButtons(): void {
    const selectedCount = this.chkBoxSelected.length;
    this.isEditButtonDisabled = selectedCount !== 1;
    this.isDeleteButtonDisabled = selectedCount !== 1;
    this.isAllSelected = this.rows.length > 0 && selectedCount === this.rows.length;
  }

  private buildListQueryParams(): Record<string, any> {
    const queryParams: Record<string, any> = {};
    if (this.currentPage > 1) {
      queryParams['page'] = this.currentPage;
    }
    if (this.selectedIntegrationCode) {
      queryParams['integrationCode'] = this.selectedIntegrationCode;
    }
    const trimmedSearch = this.searchTerm?.trim();
    if (trimmedSearch) {
      queryParams['searchTerm'] = trimmedSearch;
    }
    return queryParams;
  }

  private syncQueryParams(): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        page: this.currentPage > 1 ? this.currentPage : null,
        integrationCode: this.selectedIntegrationCode || null,
        searchTerm: this.searchTerm?.trim() || null
      },
      queryParamsHandling: 'merge',
      replaceUrl: true
    });
  }

  onPageChange(event: any): void {
    if (this.loading || this.totalItems === 0) {
      return;
    }
    const nextPage = (event?.offset ?? 0) + 1;
    if (nextPage === this.currentPage) {
      return;
    }
    this.currentPage = nextPage;
    this.syncQueryParams();
    this.loadIntegrations();
  }

  onSort(event): void {
    const sort = event?.sorts?.[0];
    if (!sort?.prop) {
      return;
    }
    this.rows = [...this.rows].sort((a, b) => {
      const aValue = (a?.[sort.prop] ?? '').toString();
      const bValue = (b?.[sort.prop] ?? '').toString();
      return aValue.localeCompare(bValue) * (sort.dir === 'desc' ? -1 : 1);
    });
  }

  homePage(): void {
    this.router.navigate(['/dashboard/dashboard1']);
  }
}
