import { AffiliateService } from '@app/core/service/affiliate-service/affiliate.service';
import { ChangeDetectorRef, Component, ViewChild, OnInit, Input, ChangeDetectionStrategy } from '@angular/core';
import { ToastrService } from 'ngx-toastr';
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from '@angular/forms';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { CommonModule } from '@angular/common';

import { TranslatePipe } from '@ngx-translate/core';
import { off } from '@angular/fire/database';
import { UserAffiliate } from '@app/core/models/user-affiliate-model/user.affiliate.model';

@Component({
  selector: 'app-my-profile-edit-personal-info-modal',
  templateUrl: './my-profile-edit-personal-info-modal.component.html',
  styleUrls: ['./my-profile-edit-personal-info-modal.component.scss'],
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, TranslatePipe],
})
export class MyProfileEditPersonalInfoModalComponent implements OnInit {
  editPersonalInfoForm: FormGroup;
  submitted = false;
  @Input() personalInfo: any = [];
  @ViewChild('editPersonalInfoModal') editPersonalInfoModal: NgbModal;
  activeTab: 'profile' | 'documents' = 'profile';

  constructor(
    private readonly modalService: NgbModal,
    private readonly formBuilder: FormBuilder,
    private readonly toastr: ToastrService,
    private readonly affiliateService: AffiliateService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadValidations();
  }

  loadValidations() {
    this.editPersonalInfoForm = this.formBuilder.group({
      user_name: ['', Validators.required],
      last_name: ['', Validators.required],
      email: ['', Validators.required],
      phone: ['', Validators.required],
      address: ['', Validators.required],
    });
  }

  openEditPersonalInfoModal(content, user: UserAffiliate) {
    this.modalService.open(content, {
      ariaLabelledBy: 'modal-basic-title',
      size: 'xl',
      centered: true,
      backdrop: 'static',
    });
    this.onSetValuesPersonalInfo(user);
    // Al modal lo abre el padre desde su plantilla: ese click ensucia la
    // vista del PADRE, no la de este componente.
    this.cdr.markForCheck();
  }

  get edit_personal_info_controls(): { [key: string]: AbstractControl } {
    return this.editPersonalInfoForm.controls;
  }

  showSuccess(message: string) {
    this.toastr.success(message, 'Success!');
  }

  closeModals() {
    this.modalService.dismissAll();
  }

  onSetValuesPersonalInfo(user: UserAffiliate) {
    this.editPersonalInfoForm.setValue({
      user_name: user.name,
      last_name: user.last_name,
      email: user.email,
      phone: user.phone,
      address: user.address,
    });
  }

  onSaveEditInfoValues() {
    this.submitted = true;
    if (this.editPersonalInfoForm.invalid) {
      return;
    }
    const { user_name, last_name, email, phone, address } =
      this.editPersonalInfoForm.value;
    const changes = { name: user_name, last_name, email, phone, address };

    // Only what the form edits: the service leaves every other field as it is.
    this.affiliateService.updateAffiliate({
      id: this.personalInfo.id,
      ...changes,
    } as UserAffiliate).subscribe(affiliate => {
      if (affiliate) {
        Object.assign(this.personalInfo, changes);
        this.showSuccess('The user was update successfully!');
        this.closeModals();
      }
    });
  }

  protected readonly off = off;
}
