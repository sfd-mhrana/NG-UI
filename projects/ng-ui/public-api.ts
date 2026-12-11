// ─── Services ─────────────────────────────────────────────────────────────────
export { MessageService } from './services/message.service';
export type { UiMessage } from './services/message.service';
export { ConfirmationService } from './services/confirmation.service';
export { NgUIConfig } from './services/ng-ui-config.service';
export type { NgUITranslationConfig, NgUIOptions } from './services/ng-ui-config.service';

// ─── Provider ─────────────────────────────────────────────────────────────────
export { provideNgUI, buildBootstrapPreset } from './provide-ng-ui';
export type { ProvideNgUIOptions, ApplyThemeOptions, BootstrapPresetConfig } from './provide-ng-ui';

// ─── Theme system ─────────────────────────────────────────────────────────────
export { applyTheme, applyPrimaryPalette, applySurfacePalette, applyPreset, applyLightSemantics, applyDarkSemantics } from './themes/applier';
export { PRIMARY_PALETTES, SURFACE_PALETTES, NOIR_PRIMARY } from './themes/palettes';
export { PRESETS, PRESET_NAMES, AURA_PRESET, LARA_PRESET, NORA_PRESET } from './themes/presets';
export type { PresetName, ThemePreset, SelectButtonTokens } from './themes/presets';
export type { ColorPalette, SurfacePalette } from './themes/palettes';

// ─── Own interfaces ───────────────────────────────────────────────────────────
export type { MenuItem, MenuItemCommandEvent } from './interfaces/menu-item';
export type { TreeNode } from './interfaces/tree-node';

// ─── Phase 1 ──────────────────────────────────────────────────────────────────
export { ConfirmDialog } from './components/confirm-dialog/confirm-dialog.component';
export { ToastComponent } from './components/toast/toast.component';

// ─── Phase 2 ──────────────────────────────────────────────────────────────────
export { ButtonComponent } from './components/button/button.component';
export type { ButtonSeverity } from './components/button/button.component';
export { FButtonDirective } from './components/button/f-button.directive';
export { TagComponent } from './components/tag/tag.component';
export { SkeletonComponent } from './components/skeleton/skeleton.component';
export { AvatarComponent } from './components/avatar/avatar.component';
export { AvatarGroupComponent } from './components/avatar/avatar-group.component';
export { DividerComponent } from './components/divider/divider.component';
export { ChipComponent } from './components/chip/chip.component';
export { ProgressbarComponent } from './components/progressbar/progressbar.component';
export { ProgressSpinnerComponent } from './components/progressspinner/progressspinner.component';
export { MessageComponent } from './components/message/message.component';
export { ImageComponent } from './components/image/image.component';

// ─── Phase 3 ──────────────────────────────────────────────────────────────────
export { InputTextDirective } from './components/input-text/input-text.directive';
export { InputPasswordDirective } from './components/input-text/input-password.directive';
export { TextareaDirective } from './components/textarea/textarea.directive';
export { SelectComponent } from './components/select/select.component';
export { MultiSelectComponent } from './components/select/multiselect.component';
export { CheckboxComponent } from './components/checkbox/checkbox.component';
export type { CheckboxChangeEvent } from './components/checkbox/checkbox.component';
export { ToggleSwitchComponent } from './components/toggleswitch/toggleswitch.component';
export { ToggleButtonComponent } from './components/togglebutton/togglebutton.component';
export { SelectButtonComponent } from './components/selectbutton/selectbutton.component';
export { PasswordComponent } from './components/password/password.component';
export { InputNumberComponent } from './components/inputnumber/inputnumber.component';
export { RadioButtonComponent } from './components/radiobutton/radiobutton.component';
export type { RadioButtonClickEvent } from './components/radiobutton/radiobutton.component';
export { RatingComponent } from './components/rating/rating.component';
export { IconFieldComponent } from './components/iconfield/iconfield.component';
export { InputIconComponent } from './components/inputicon/inputicon.component';
export { DatePickerComponent } from './components/datepicker/datepicker.component';
export { FileUploadComponent } from './components/fileupload/fileupload.component';
export type { FileSelectEvent, FileRemoveEvent, FileUploadContentContext } from './components/fileupload/fileupload.component';

// ─── Phase 4 ──────────────────────────────────────────────────────────────────
export { DialogComponent } from './components/dialog/dialog.component';
export type { DialogPosition } from './components/dialog/dialog.component';
export { DrawerComponent } from './components/drawer/drawer.component';
export type { DrawerPosition } from './components/drawer/drawer.component';
export { PopoverComponent } from './components/popover/popover.component';

// ─── Phase 5 ──────────────────────────────────────────────────────────────────
export { CardComponent } from './components/card/card.component';
export { PanelComponent } from './components/panel/panel.component';
export { TabsComponent, TabComponent, TabListComponent, TabPanelComponent, TabPanelsComponent } from './components/tabs/tabs.component';
export { TabsContext } from './components/tabs/tabs.context';
export { AccordionComponent, AccordionPanelComponent, AccordionHeaderComponent, AccordionContentComponent } from './components/accordion/accordion.component';
export { AccordionContext } from './components/accordion/accordion.context';
export { StepsComponent } from './components/steps/steps.component';
export type { StepsMenuItem } from './components/steps/steps.component';
export { SplitterComponent, SplitterPanelComponent } from './components/splitter/splitter.component';
export { ToolbarComponent } from './components/toolbar/toolbar.component';

// ─── Phase 6 ──────────────────────────────────────────────────────────────────
export { TableComponent } from './components/table/table.component';
export type { TableLazyLoadEvent } from './components/table/table.component';
export { SortIconComponent, SortableColumnDirective } from './components/table/sort-icon.component';
export { PaginatorComponent } from './components/paginator/paginator.component';
export type { PaginatorState } from './components/paginator/paginator.component';
export { ChartComponent } from './components/chart/chart.component';
export { TooltipDirective } from './components/tooltip/tooltip.directive';
export { StyleClassDirective } from './components/styleclass/styleclass.directive';

// ─── Phase 7 — fully native ───────────────────────────────────────────────────
export { AutoCompleteComponent } from './components/autocomplete/autocomplete.component';
export type { AutoCompleteCompleteEvent, AutoCompleteSelectEvent } from './components/autocomplete/autocomplete.component';
export { ColorPickerComponent } from './components/colorpicker/colorpicker.component';
export type { ColorFormat, ColorPickerChangeEvent } from './components/colorpicker/colorpicker.component';
export { ListboxComponent } from './components/listbox/listbox.component';
export type { ListboxChangeEvent } from './components/listbox/listbox.component';
export { SplitButtonComponent } from './components/splitbutton/splitbutton.component';
export { TreeTableComponent, TreeTableTogglerComponent, TreeTableService } from './components/treetable/treetable.component';
export type { TreeTableNode } from './components/treetable/treetable.component';
export { TreeSelectComponent } from './components/treeselect/treeselect.component';
export type { TreeSelectionMode } from './components/treeselect/treeselect.component';

// ─── Phase 9 — Component library extensions ───────────────────────────────────────────────────
export { BadgeComponent } from './components/badge/badge.component';
export type { BadgeSeverity, BadgeSize } from './components/badge/badge.component';
export { OverlayBadgeComponent } from './components/overlaybadge/overlaybadge.component';
export { FieldsetComponent } from './components/fieldset/fieldset.component';
export { FloatLabelComponent } from './components/floatlabel/floatlabel.component';
export type { FloatLabelVariant } from './components/floatlabel/floatlabel.component';
export { IftaLabelComponent } from './components/iftalabel/iftalabel.component';
export { ButtonGroupComponent } from './components/buttongroup/buttongroup.component';
export { InputGroupComponent, InputGroupAddonComponent } from './components/inputgroup/inputgroup.component';
export { ScrollTopComponent } from './components/scrolltop/scrolltop.component';
export { MeterGroupComponent } from './components/metergroup/metergroup.component';
export type { MeterItem } from './components/metergroup/metergroup.component';
export { FluidComponent } from './components/fluid/fluid.component';
export { BlockUiComponent } from './components/blockui/blockui.component';
export { MenuComponent } from './components/menu/menu.component';
export { MenubarComponent } from './components/menubar/menubar.component';
export { TieredMenuComponent } from './components/tieredmenu/tieredmenu.component';
export { ContextMenuComponent } from './components/contextmenu/contextmenu.component';
export { MegaMenuComponent } from './components/megamenu/megamenu.component';
export { PanelMenuComponent } from './components/panelmenu/panelmenu.component';
export { BreadcrumbComponent } from './components/breadcrumb/breadcrumb.component';
export { SpeedDialComponent } from './components/speeddial/speeddial.component';
export type { SpeedDialDirection, SpeedDialType } from './components/speeddial/speeddial.component';
export { DockComponent } from './components/dock/dock.component';
export { InputMaskDirective } from './components/inputmask/inputmask.directive';
export { InputOtpComponent } from './components/inputotp/inputotp.component';
export { SliderComponent } from './components/slider/slider.component';
export { KnobComponent } from './components/knob/knob.component';
export { CascadeSelectComponent } from './components/cascadeselect/cascadeselect.component';
export { KeyFilterDirective } from './components/keyfilter/keyfilter.directive';
export type { KeyFilterPreset } from './components/keyfilter/keyfilter.directive';
export { ConfirmPopupComponent } from './components/confirmpopup/confirmpopup.component';
export { DynamicDialogComponent } from './components/dynamicdialog/dynamicdialog.component';
export {
  DynamicDialogService,
  DynamicDialogRef,
  DYNAMIC_DIALOG_DATA,
  DYNAMIC_DIALOG_REF,
} from './components/dynamicdialog/dynamicdialog.service';
export type { DynamicDialogConfig } from './components/dynamicdialog/dynamicdialog.service';
export { InplaceComponent } from './components/inplace/inplace.component';
export { TreeComponent } from './components/tree/tree.component';
export type { TreeSelectionMode as TreeComponentSelectionMode } from './components/tree/tree.component';
export { TimelineComponent } from './components/timeline/timeline.component';
export type { TimelineAlign, TimelineLayout } from './components/timeline/timeline.component';
export { DataViewComponent } from './components/dataview/dataview.component';
export type { DataViewLayout } from './components/dataview/dataview.component';
export { CarouselComponent } from './components/carousel/carousel.component';
export { ScrollPanelComponent } from './components/scrollpanel/scrollpanel.component';
export { ScrollerComponent } from './components/scroller/scroller.component';
export { OrganizationChartComponent } from './components/organizationchart/organizationchart.component';
export { PickListComponent } from './components/picklist/picklist.component';
export { OrderListComponent } from './components/orderlist/orderlist.component';
export { GalleriaComponent } from './components/galleria/galleria.component';
export type { GalleriaItem } from './components/galleria/galleria.component';
export { EditorComponent } from './components/editor/editor.component';
export { TerminalComponent } from './components/terminal/terminal.component';
export type { TerminalCommandEvent } from './components/terminal/terminal.component';
export { ImageCompareComponent } from './components/imagecompare/imagecompare.component';
export { AnimateOnScrollDirective } from './components/animateonscroll/animateonscroll.directive';
export { AutoFocusDirective } from './components/autofocus/autofocus.directive';
export { RippleDirective } from './components/ripple/ripple.directive';

// ─── Phase 8 — Icon ───────────────────────────────────────────────────────────
export { UiIconComponent } from './components/icon/ui-icon.component';

// ─── Shared utilities ─────────────────────────────────────────────────────────
export { FTemplateDirective } from './components/shared/ftemplate.directive';
export { OverflowTitleDirective } from './components/shared/overflow-title.directive';
export { OverlayStackService } from './services/overlay-stack.service';
export {
  attachOverlayPosition,
  computeOverlayPlacement,
  overlayPlacementStyle,
  overlayPosition,
} from './components/shared/overlay-position';
export type {
  OverlayAlign,
  OverlayDirection,
  OverlayPlacement,
  OverlayPositionConfig,
  OverlayPositionOptions,
} from './components/shared/overlay-position';
