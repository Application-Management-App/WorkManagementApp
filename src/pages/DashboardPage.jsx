import { useState, useEffect, useRef, useCallback } from "react";
import {
  getApplications,
  getApplicationsInList,
  createApplication,
  updateApplication,
  updateApplicationStatus,
  deleteApplication,
} from "../services/applicationService.js";
import {
  createApplicationSentStep,
  updateTaskNumber,
  updateTaskTitle,
  getTasksByApplication,
  getSentDates,
  setCompletedDate,
  createTask,
  toggleTaskComplete,
  deleteTask,
} from "../services/taskService.js";
import ApplicationCard from "../components/ApplicationCard.jsx";
import ReminderCard from "../components/ReminderCard.jsx";
import DetailPanel from "../components/DetailPanel.jsx";
import AddApplicationForm from "../components/AddApplicationForm.jsx";
import ListsPanel from "../components/ListsPanel.jsx";
import SettingsPanel from "../components/SettingsPanel.jsx";
import ShareBox from "../components/ShareBox.jsx";
import Toast from "../components/Toast.jsx";
import underline from "../assets/underline.svg";
import { buildReminders, DEFAULT_REMINDER_SETTINGS } from "../utilities/reminders.js";
import { getComments, addComment, deleteComment } from "../services/commentService.js";
import { getMyLists, createList, getSharedWithMe, deleteList, updateList, findUnsortedList } from "../services/listService.js";
import { migrateCompanyNameData, migrateContactPersonData } from "../services/migrateData.js";
import ConfirmationOverlay from "../components/ConfirmationOverlay.jsx";
import { getReminderSettings, saveReminderSettings } from "../services/settingsService.js";

/**
 * The applications shown for a list: all of them (null), the ones in no
 * list ("unsorted"), or the ones in one list.
 *
 * @param {Array<Object>} apps - The user's applications
 * @param {string|null} listId - List id, "unsorted" or null
 * @returns {Array<Object>}
 */
function appsInList(apps, listId) {
  if (listId === null) return apps;
  //if (listId === "unsorted") return apps.filter((app) => app.listId === null);
  return apps.filter((app) => app.listId === listId);
}

/**
 * Main dashboard page — the single top-level page component.
 * Manages all application state using the Lifting State Up pattern:
 * state lives here and is passed down to child components via props,
 * while callbacks are passed for children to trigger state changes.
 *
 * Layout: left sidebar (application list + reminders) and right panel
 * (detail view or add/edit form). On mobile, only one panel is visible.
 */
export default function DashboardPage({ user, onLogout }) {
  const [applications, setApplications] = useState([]);
  const [reminders, setReminders] = useState([]);
  // The user's reminder settings (Settings screen); null until loaded
  const [reminderSettings, setReminderSettings] = useState(null);
  const [selectedApp, setSelectedApp] = useState(null);
  const [selectedTasks, setSelectedTasks] = useState([]);
  const [comments, setComments] = useState([]);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingApp, setEditingApp] = useState(null);
  const [lists, setLists] = useState([]);
  const [editList, setEditList] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [showLists, setShowLists] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  // Which applications the start screen shows: null = all, "unsorted", or a list id
  const [activeListId, setActiveListId] = useState(null);
  const [sharedLists, setSharedLists] = useState([]);
  // A list someone shared with me that is open right now (view only), or null
  const [sharedList, setSharedList] = useState(null);
  const [sharedApps, setSharedApps] = useState([]);
  // Short message at the bottom of the screen (null: none)
  const [toast, setToast] = useState(null);
  // Is the share pop-up open on the list page?
  const [showShare, setShowShare] = useState(false);
  // The "Share list" button, so focus can go back to it when the pop-up closes
  const shareButtonRef = useRef(null);

  // Confirmation overlay
  const [showOverlay, setShowOverlay] = useState(false);
  const [overlayData, setOverlayData] = useState({ title: "", msg: "", cancelBtnText: "", confirmBtnText: "" });

  const [error, setError] = useState("");

  //console.log(lists);

  /**
   * Work out the reminders (deadlines and follow-ups that are due) for the
   * header band. The rules live in utilities/reminders.js.
   *
   * @param {Array<Object>} apps - List of application objects
   * @param {Object|null} [settings] - Reminder settings to use; by default the
   *   current ones (null before they are loaded means the defaults)
   */
  async function refreshReminders(apps, settings = reminderSettings) {
    const sentDates = await getSentDates(apps.map((app) => app.id));
    setReminders(buildReminders(apps, sentDates, new Date(), settings ?? undefined));
  }

  /**
   * Save new reminder settings and recalculate the reminders straight away
   * ("Saving recalculates all existing reminders"). Errors are passed on,
   * so SettingsPanel can show them.
   *
   * @param {Object} settings - {deadline, followUpAfterDeadline, followUpAfterSent}
   */
  async function handleSaveSettings(settings) {
    await saveReminderSettings(settings);
    setReminderSettings(settings);
    await refreshReminders(applications, settings);
  }

  /**
   * Reload the task list for the currently selected application.
   *
   * @param {string} appId - Parse object ID of the application
   */
  async function refreshSelectedTasks(appId) {
    const [tasks, appComments] = await Promise.all([
      getTasksByApplication(appId),
      getComments(appId),
    ]);
    setSelectedTasks(tasks);
    setComments(appComments);
  }

  /**
   * Log errors, and if the server no longer accepts the login
   * (for example after logging out in another tab), log out here too.
   *
   * @param {Error} err - The error from Parse
   * @param {string} label - What was being done, for the console
   */
  function handleError(err, label) {
    console.error(label, err);
    if (err?.code === 209) onLogout(); // 209 = invalid session token
  }

  /** Add a comment to the selected application and reload its comments */
  async function handleAddComment(text) {
    try {
      await addComment(selectedApp.id, text);
      setComments(await getComments(selectedApp.id));
    } catch (err) {
      handleError(err, "Failed to add comment:");
    }
  }

  /** Delete one of my comments and reload the comments */
  async function handleDeleteComment(commentId) {
    try {
      await deleteComment(commentId);
      setComments(await getComments(selectedApp.id));
    } catch (err) {
      handleError(err, "Failed to delete comment:");
    }
  }

  /** Load all applications and reminders on initial mount */
  useEffect(() => {
    async function init() {
      try {
        //await migrateCompanyNameData();         // Was used to migrate into the new Company ContactPerson structure structure
        //await migrateContactPersonData();
        const apps = await getApplications();
        if (apps.length > 0) await refreshSelectedTasks(apps[0].id);
        setApplications(apps);
        if (apps.length > 0) setSelectedApp(apps[0] ?? null);

        setLists(await getMyLists());
        setSharedLists(await getSharedWithMe());
        // Load the settings first: the reminders depend on them.
        // If that fails, the reminders still work with the defaults.
        let settings = null;
        try {
          settings = await getReminderSettings();
          setReminderSettings(settings);
        } catch (err) {
          handleError(err, "Failed to load reminder settings:");
        }
        await refreshReminders(apps, settings);
        
      } catch (err) {
        handleError(err, "Failed to load dashboard data:");
      }
    }
    init();
    // Runs once when the dashboard appears; handleError only needs onLogout,
    // which does not change while this dashboard is shown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  useEffect(() => {
    setSelectedApp(visibleApps[0] ?? null);
  }, [activeListId])

  /**
   * Load everything again from the server, so changes another user made
   * (for example in a shared list) show up. Keeps the current selection.
   */
  async function handleRefresh() {
    try {
      const apps = await getApplications();
      setApplications(apps);
      setLists(await getMyLists());
      const shared = await getSharedWithMe();
      setSharedLists(shared);

      await refreshReminders(apps);

      let refreshedApps = apps;
      if (sharedList) {
        const listStillShared = shared.some((list) => list.id === sharedList.id);   // Check if the list is still shared with me 
        if (listStillShared) {
          refreshedApps = await getApplicationsInList(sharedList.id);
          if (refreshedApps) setSharedApps(refreshedApps);
        } else {
          // The owner stopped sharing: leave the list instead of showing it empty
          handleLeaveShared();
          return;
        }
      }

      if (selectedApp) {
        // What is shown on the left right now: the shared list, or my own list
        const visibleNow = sharedList ? refreshedApps : appsInList(refreshedApps, activeListId);
        const updated = visibleNow.find((app) => app.id === selectedApp.id);
        if (updated) {
          setSelectedApp(updated);
          await refreshSelectedTasks(updated.id);
        } else {
          // Moved out of this list or deleted: open the first one left, or none,
          // and on mobile go back to the list instead of an empty screen
          const next = visibleNow[0] ?? null;
          setSelectedApp(next);
          setMobileDetailOpen(false);
          if (next) {
            await refreshSelectedTasks(next.id);
          } else {
            setSelectedTasks([]);
            setComments([]);
          }
        }
      }
    } catch (err) {
      handleError(err, "Failed to refresh:");
    }
  }

  // Reload when the user comes back to this window or tab, so changes
  // another user made show up without a button. No dependency array:
  // the listener is renewed after every render, so it always uses the
  // newest handleRefresh (and with it the current list and selection).
  useEffect(() => {
    function refreshWhenVisible() {
      if (document.visibilityState === "visible") handleRefresh();
    }
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  });

  /**
   * Open a list someone shared with me, view only.
   *
   * @param {{id: string, name: string, ownerName: string}} list
   */
  async function handleOpenShared(list) {
    setShowShare(false);
    try {
      const apps = await getApplicationsInList(list.id);
      setSharedList(list);
      setSharedApps(apps);
      setActiveListId(null);
      setShowLists(false);
      setShowSettings(false);
      setShowAddForm(false);
      setEditingApp(null);
      setSelectedApp(apps[0] ?? null);
      if (apps[0]) {
        await refreshSelectedTasks(apps[0].id);
      } else {
        setSelectedTasks([]);
        setComments([]);
      }
    } catch (err) {
      console.error("Failed to open shared list:", err);
    }
  }

  /** From inside a list (own or shared), go back to the "My lists" screen */
  function handleBackToLists() {
    setShowShare(false);
    if (sharedList) handleLeaveShared();
    setActiveListId(null);
    setShowSettings(false);
    setShowLists(true);
  }

  /** Back to the start screen with all my applications */
  function handleShowAll() {
    setShowShare(false);
    if (sharedList) handleLeaveShared();
    setActiveListId(null);
    setShowLists(false);
    setShowSettings(false);
  }

  /** Open the Settings screen */
  function handleShowSettings() {
    setShowLists(false);
    setShowSettings(true);
  }

  /**
   * Tapping a reminder opens its application.
   *
   * @param {string} applicationId - Parse ID of the reminder's application
   */
  function handleOpenReminder(applicationId) {
    const app = applications.find((a) => a.id === applicationId);
    if (app) handleSelectApp(app);
  }

  /**
   * Move the selected application to another list from the detail view.
   *
   * @param {string} applicationId - Parse ID of the application
   * @param {string|null} listId - New list, or null for Unsorted
   */
  async function handleListChange(applicationId, listId) {
    try {
      await updateApplication(applicationId, { listId });
      const apps = await getApplications();
      setApplications(apps);
      // Inside a list, the moved application may no longer belong to it:
      // show the list's first application (or none), and on mobile go back
      // to the list instead of staying on an application that left it
      const inList = appsInList(apps, activeListId);
      if (!inList.some((app) => app.id === applicationId)) {
        const next = inList[0] ?? null;
        setSelectedApp(next);
        setMobileDetailOpen(false);
        if (next) {
          await refreshSelectedTasks(next.id);
        } else {
          setSelectedTasks([]);
          setComments([]);
        }
        return;
      }
      const updated = apps.find((a) => a.id === applicationId);
      if (updated) setSelectedApp(updated);
    } catch (err) {
      handleError(err, "Failed to move application:");
    }
  }

  /** Leave a shared list and go back to my own applications */
  function handleLeaveShared() {
    setSharedList(null);
    setSharedApps([]);
    setSelectedApp(null);
    setSelectedTasks([]);
    setComments([]);
  }

  /**
   * Select an application: close the add form, load its tasks,
   * and open the detail panel on mobile.
   *
   * @param {Object} app - The application object to select
   */
  async function handleSelectApp(app) {
    setShowAddForm(false);
    setSelectedApp(app);
    await refreshSelectedTasks(app.id);
    setMobileDetailOpen(true);
  }

  /**
   * Toggle a task's completion and handle the R3 requirement:
   * if "Application sent" is completed while status is "saved",
   * automatically change the status to "applied".
   *
   * @param {string} taskId - Parse object ID of the task to toggle
   */
  async function handleToggleTask(taskId) {
    try {
      const result = await toggleTaskComplete(taskId);
      if (selectedApp) {
        const task = selectedTasks.find((t) => t.id === taskId);
        const isSentStep = task && task.taskType === "submit";
        // FR3.5: ticking "Application sent" sets the status to applied,
        // unticking it sets it back to saved
        if (isSentStep && result.completedAt !== null && selectedApp.status === "saved") {
          await handleStatusChange(selectedApp.id, "applied");
        } else if (isSentStep && result.completedAt === null && selectedApp.status === "applied") {
          await handleStatusChange(selectedApp.id, "saved");
        } else {
          await refreshSelectedTasks(selectedApp.id);
          await refreshReminders(applications);
        }
      }
    } catch (err) {
      console.error("Failed to toggle task:", err);
    }
  }

  /**
   * Change the date the selected application was sent (FR3.7), then
   * reload its steps and the reminders, which depend on that date.
   *
   * @param {string} taskId - The "Application sent" step
   * @param {Date} date - The new sent date
   */
  async function handleChangeSentDate(taskId, date) {
    await setCompletedDate(taskId, date);
    await refreshSelectedTasks(selectedApp.id);
    await refreshReminders(applications);
  }

  /**
   * Add a new custom step to the selected application.
   * While "Application sent" is open, new steps go above it,
   * so it stays at the bottom. Once it is ticked, new steps go below it.
   *
   * @param {string} title - Title for the new step
   */
  async function handleAddTask(title) {
    try {
      const sentStep = selectedTasks.find((t) => t.taskType === "submit");
      const highest = selectedTasks.length > 0
        ? Math.max(...selectedTasks.map((t) => t.taskNumber))
        : 0;

      await createTask({
        applicationId: selectedApp.id,
        taskNumber: highest + 1,
        title,
        taskType: "custom",
      });

      if (sentStep && sentStep.completedAt == null) {
        await updateTaskNumber(sentStep.id, highest + 2);
      }

      await refreshSelectedTasks(selectedApp.id);
      await refreshReminders(applications);
    } catch (err) {
      console.error("Failed to add task:", err);
    }
  }

  async function handleEditTask(taskID, newTitle) {
    try {
      await updateTaskTitle(taskID, newTitle);

      await refreshSelectedTasks(selectedApp.id);
      await refreshReminders(applications);
    } catch (err) {
      console.error("Failed to update task:", err)
    }
  }

  
  /**
   * Change an application's status.
   * Updates both the database and local React state to keep the UI in sync.
   *
   * @param {string} applicationId - Parse object ID
   * @param {string} newStatus - The new status value
   */
  async function handleStatusChange(applicationId, newStatus) {
    try {
      await updateApplicationStatus(applicationId, newStatus);

      // FR3.5: keep "Application sent" in line with the status. A status that
      // means the application went out ticks it, "saved" unticks it.
      // "closed" leaves it as it is (a job can close before you applied).
      const steps = await getTasksByApplication(applicationId);
      const sentStep = steps.find((t) => t.taskType === "submit");
      if (sentStep) {
        const isSent = sentStep.completedAt !== null;
        const meansSent = ["applied", "interview", "accepted", "rejected"].includes(newStatus);
        if ((meansSent && !isSent) || (newStatus === "saved" && isSent)) {
          await toggleTaskComplete(sentStep.id);
        }
      }

      const updatedApps = applications.map((app) =>
        app.id === applicationId ? { ...app, status: newStatus } : app
      );
      setApplications(updatedApps);
      // The status decides which reminders are due (e.g. no follow-up after an answer)
      await refreshReminders(updatedApps);
      if (selectedApp?.id === applicationId) {
        setSelectedApp((prev) => ({ ...prev, status: newStatus }));
        await refreshSelectedTasks(applicationId);
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  }

  /**
   * Enter edit mode: store the application data and show the edit form.
   *
   * @param {Object} app - The application to edit
   */
  function handleEditClick(app) {
    setEditingApp(app);
    setShowAddForm(false);
    setMobileDetailOpen(true);
  }

  /**
   * Submit edited application data, refresh the list, and exit edit mode.
   *
   * @param {Object} data - Updated form data
   */
  async function handleEditSubmit(data) {
    try {
      await updateApplication(editingApp.id, data);
      const apps = await getApplications();
      setApplications(apps);
      await refreshReminders(apps);
      const updated = apps.find((a) => a.id === editingApp.id);
      setEditingApp(null);
      if (updated) {
        setSelectedApp(updated);
        await refreshSelectedTasks(updated.id);
      }
    } catch (err) {
      console.error("Failed to update application:", err);
    }
  }

  /** Cancel editing and return to the detail view */
  function handleEditCancel() {
    setEditingApp(null);
  }

  /**
   * Saves the new list name
   * Throws an error message if name left empty
   * 
   * @param {*} e 
   * @returns 
   */
  async function handleEditList(e) {
    e.preventDefault();
    setError("");

    if (newListName.trim() === "") {
      setError("Give the list a name.");
      return;
    }
    try {
      await updateList(activeListId, newListName);

      setLists(await getMyLists());
      setSharedLists(await getSharedWithMe());

      const apps = await getApplications();
      setApplications(apps);

      setNewListName("");
      setEditList(false);
    } catch (err) {
      setError(err.message);
    }
  }

  /**
   * Delete an application after user confirmation via window.confirm().
   * Also removes associated tasks (handled by applicationService).
   * After deletion, selects the first remaining application.
   *
   * @param {string} applicationId - Parse object ID to delete
   */
  async function handleDeleteApplication(applicationId) {
    //if (!window.confirm("Are you sure you want to delete this application?")) return;
    try {
      await deleteApplication(applicationId);
      setEditingApp(null);
      const apps = await getApplications();
      setApplications(apps);
      await refreshReminders(apps);
      if (selectedApp?.id === applicationId) {
        if (apps.length > 0) {
          setSelectedApp(apps[0]);
          await refreshSelectedTasks(apps[0].id);
        } else {
          setSelectedApp(null);
          setSelectedTasks([]);
        }
      }
      setMobileDetailOpen(false);
    } catch (err) {
      console.error("Failed to delete application:", err);
    }
  }

  /**
   * Delete a whole list and moving its contents to unsorted
   * 
   * @param {string} listId
   */
  async function handleDeleteList(listId) {
    try {
      await deleteList(listId);
      setLists(await getMyLists());
      setEditList(false);
      setShowLists(true);
    } catch (err) {
      console.error("Failed to delete list:", err);
    }
  }

  /**
   * Delete a single task and refresh the task list and reminders.
   *
   * @param {string} taskId - Parse object ID of the task to delete
   */
  async function handleDeleteTask(taskId) {
    try {
      await deleteTask(taskId);
      if (selectedApp) {
        await refreshSelectedTasks(selectedApp.id);
        await refreshReminders(applications);
      }
    } catch (err) {
      console.error("Failed to delete task:", err);
    }
  }

  /** Mobile back button: close the detail panel and reset form state */
  function handleMobileBack() {
    setMobileDetailOpen(false);
    setShowAddForm(false);
    setEditingApp(null);
  }

  /** Open the "add application" form and show it on mobile */
  function handleAddClick() {
    setShowAddForm(true);
    setMobileDetailOpen(true);
  }

  /**
   * Submit a new application, give it the "Application sent" step,
   * refresh the list, and select the newly created application.
   *
   * @param {Object} data - Form data for the new application
   */
  async function handleFormSubmit(data) {
    try {
      const created = await createApplication(data);
      await createApplicationSentStep(created.id);
      const apps = await getApplications();
      setApplications(apps);
      await refreshReminders(apps);
      setShowAddForm(false);
      setMobileDetailOpen(false);
      const newApp = apps.find((a) => a.id === created.id) || apps[0];
      if (newApp) {
        setSelectedApp(newApp);
        await refreshSelectedTasks(newApp.id);
      }
    } catch (err) {
      console.error("Failed to create application:", err);
    }
  }

  /**
   * Create a new list and reload the user's lists.
   * Errors are passed on, so ListsPanel can show them.
   *
   * @param {string} name - Name of the new list
   */
  async function handleCreateList(name) {
    await createList(name);
    setLists(await getMyLists());
  }

  /** Close the share pop-up and put focus back on the "Share list" button */
  function handleCloseShare() {
    setShowShare(false);
    shareButtonRef.current?.focus();
  }

  /** Hide the toast */
  const handleCloseToast = useCallback(() => setToast(null), []);

  /** After sharing or stopping, reload my lists so "Shared with" is up to date */
  async function handleSharingChanged() {
    setLists(await getMyLists());
  }

  /**
   * Show one list on the start screen (or all)
   * and close the "My lists" screen.
   *
   * @param {string|null} listId - List id or null for all
   */
  async function handleOpenList(listId) {
    setShowShare(false);
    setActiveListId(listId);
    setShowLists(false);
    // Keep the open application if it is in this list, otherwise show the
    // list's first application (or none), never one from another list
    const inList = appsInList(applications, listId);
    if (selectedApp && inList.some((app) => app.id === selectedApp.id)) return;
    const first = inList[0] ?? null;
    setSelectedApp(first);
    try {
      if (first) {
        await refreshSelectedTasks(first.id);
      } else {
        setSelectedTasks([]);
        setComments([]);
      }
    } catch (err) {
      handleError(err, "Failed to load the application:");
    }
  }

  /** Cancel the add form and close it on mobile */
  function handleFormCancel() {
    setShowAddForm(false);
    setMobileDetailOpen(false);
  }

  function handleToggleShowOverlay(e, show) {
    e?.stopPropagation();
    setShowOverlay(show);
  }
  function handleOverlayConfirm(e) {
    handleToggleShowOverlay(e, false)
    if (editingApp) { handleDeleteApplication(editingApp?.id); }
    else { handleDeleteList(activeListId)}
  }

  const thisList = lists.find((list) => list.id === activeListId) ?? null;
  const isUnsorted = thisList?.isDefault;

  // Applications shown on the start screen, depending on the opened list
  const visibleApps = sharedList ? sharedApps : appsInList(applications, activeListId);

  const title = sharedList
    ? sharedList.name
    : activeListId === null
      ? "All applications"
      : thisList?.name ?? "list";

  const canListBeDeleted = !sharedList && activeListId && !isUnsorted;
  
  // The own list that is open (not All, not Unsorted, not shared with me):
  // only then the title row gets "Share list" and the "Shared with" line
  const activeList = canListBeDeleted ? thisList : null;

  // Feedback only shows once the application's list is shared:
  // always in a list shared with me, in my own lists when it has members
  const selectedList = selectedApp ? lists.find((list) => list.id === selectedApp.listId) : null;
  const feedbackShown = sharedList !== null || (selectedList?.memberNames?.length ?? 0) > 0;

  // Decide what to show in the right panel based on current mode
  let rightPanel;
  if (showAddForm) {
    rightPanel = (
      <AddApplicationForm
        lists={lists}
        defaultListId={activeListId}
        onSubmit={handleFormSubmit}
        backLabel={title}
        onCancel={handleFormCancel}
        onBack={handleMobileBack}
      />
    );
  } else if (editingApp) {
    rightPanel = (
      <AddApplicationForm
        lists={lists}
        initialData={editingApp}
        backLabel={title}
        onDelete={(e) => handleToggleShowOverlay(e, true)}
        onSubmit={handleEditSubmit}
        onCancel={handleEditCancel}
        onBack={handleMobileBack}
        onOpenOverlay={setOverlayData}  // Get data for delete confirmation overlay
      />
    );
  } else if (selectedApp && visibleApps.length > 0) {
    rightPanel = (
      <DetailPanel
        application={selectedApp}
        tasks={selectedTasks}
        onToggleTask={handleToggleTask}
        onAddTask={handleAddTask}
        onEditTask={handleEditTask}
        onDeleteTask={handleDeleteTask}
        onStatusChange={handleStatusChange}
        onEdit={handleEditClick}
        lists={lists}
        onListChange={handleListChange}
        onBack={handleMobileBack}
        readOnly={sharedList !== null}
        comments={comments}
        onAddComment={handleAddComment}
        onDeleteComment={handleDeleteComment}
        currentUserId={user.id}
        ownerName={sharedList ? sharedList.ownerName : null}
        showFeedback={feedbackShown}
        onChangeSentDate={handleChangeSentDate}
        isOwner={sharedList === null}
        backLabel={title}
        onOpenSettings={handleShowSettings}
      />
    );
  }

  let overlayPanel;
  if (showOverlay){
    overlayPanel = <ConfirmationOverlay
      title={overlayData?.title}
      msg={overlayData?.msg}
      cancelText={overlayData?.cancelBtnText}
      confirmText={overlayData?.confirmBtnText}
      onCancel={(e) => handleToggleShowOverlay(e, false)}
      onConfirm={(e) => {handleOverlayConfirm(e)}}
    />
  };

  // Which screen the left side shows, and its title in the header band
  const mainView = showSettings ? "settings" : showLists ? "lists" : "apps";
  const pageTitle = showSettings ? "Settings" : showLists ? "My lists" : title;

  return (
    <div className={`page-layout${mobileDetailOpen ? " mobile-detail-open" : ""}`}>
      <div>
        {overlayPanel}
      </div>

      <nav className="top-bar top-bar-fixed">
        {showLists || showSettings ? (
          <button className="btn btn-secondary" onClick={handleShowAll}>
            ‹ All applications
          </button>
        ) : activeListId !== null || sharedList ? (
          <button className="btn btn-secondary" onClick={handleBackToLists}>
            ‹ My lists
          </button>
        ) : (
          <button className="btn btn-secondary" onClick={() => setShowLists(true)}>
            My lists ›
          </button>
        )}
        {!showSettings && (
          <button
            className="account-button"
            onClick={handleShowSettings}
            aria-label={`Settings, logged in as ${user.username}`}
            title={`Logged in as ${user.username}`}
          >
            {user.username.charAt(0).toUpperCase()}
          </button>
        )}
      </nav>

      <header className="header-band">
        {/*<nav className="top-bar">
          {showLists || showSettings ? (
            <button className="btn btn-secondary" onClick={handleShowAll}>
              ‹ All applications
            </button>
          ) : activeListId !== null || sharedList ? (
            <button className="btn btn-secondary" onClick={handleBackToLists}>
              ‹ My lists
            </button>
          ) : (
            <button className="btn btn-secondary" onClick={() => setShowLists(true)}>
              My lists ›
            </button>
          )}
          {!showSettings && (
            <button
              className="account-button"
              onClick={handleShowSettings}
              aria-label={`Settings, logged in as ${user.username}`}
              title={`Logged in as ${user.username}`}
            >
              {user.username.charAt(0).toUpperCase()}
            </button>
          )}
        
        </nav>*/}
        {!editList ? (
          <>
            <div className="page-title">
              <h1>
                <span className="title-text-row">
                  {pageTitle}
                  {canListBeDeleted && (
                    <button className="ghost-btn" onClick={() => {
                      setNewListName(pageTitle);    // This makes the rename input text field start with the list name as its value
                      setEditList(true)
                    }}>
                      Edit ›
                    </button>
                  )}
                </span>
                {/* Pencil underline: decoration only, hidden from screen readers */}
                <img src={underline} alt="" aria-hidden="true" className="title-underline" />
                {mainView === "apps" && sharedList && (
                  <p className="text-meta">Shared by {sharedList.ownerName}</p>
                )}
                {/* Only shown when the list is shared */}
                {mainView === "apps" && activeList?.memberNames?.length > 0 && (
                  <p className="text-meta">Shared with {activeList.memberNames.join(", ")}</p>
                )}
              </h1>
              {mainView === "apps" && activeList && (
                <button
                  ref={shareButtonRef}
                  className="btn btn-secondary"
                  aria-haspopup="dialog"
                  aria-expanded={showShare}
                  onClick={() => setShowShare(true)}
                >
                  Share
                </button>
              )}
            </div>
          </>
        ) : (
          <form className="new-list-form" onSubmit={handleEditList}>
            <div className="form-field">
              <label htmlFor="newList">{`Rename ${pageTitle}`}</label>
              <span className="input-with-counter">
                <input
                  id="newList"
                  type="text"
                  value={newListName}
                  maxLength={60}
                  onChange={(e) => setNewListName(e.target.value)}
                  placeholder="e.g. Design jobs"
                  aria-invalid={error ? "true" : "false"}
                />
                <span className="detail-muted detail-empty char-counter">
                  {newListName.length} / 60
                </span>
              </span>
            </div>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div className="button-row">
              <button type="submit" className="btn btn-primary">Save</button>
              <button type="button" className="btn btn-secondary" onClick={() => setEditList(false)}>
                Cancel
              </button>
              {canListBeDeleted && (
                <button type="button" className="btn btn-danger delete-application" onClick={(e) => {
                  setOverlayData({
                    title: `Delete ${title}?`,
                    msg: `Deleting the list will not delete the ${visibleApps.length} applications inside it. They will be relocated to the "Unsorted" list`,
                    cancelBtnText: "Cancel",
                    confirmBtnText: "Confirm"
                  },
                  handleToggleShowOverlay(e, true, true)
                )
                }}>
                  Delete List
                </button>
              )}
            </div>
          </form>
        )}
        {mainView === "apps" && !sharedList && reminders.length > 0 && (
          <section className="reminders" aria-labelledby="remindersHeading">
            <h2 id="remindersHeading" className="visually-hidden">Next steps</h2>
            {reminders.map((task) => (
              <ReminderCard
                key={`${task.applicationId}-${task.kind}`}
                reminder={task}
                onOpen={handleOpenReminder}
              />
            ))}
          </section>
        )}
      </header>
      <div className="dashboard-container">
        {mainView === "settings" ? (
          <SettingsPanel
            // Until the saved settings have loaded the form shows the defaults;
            // the key gives it a fresh start once they arrive
            key={reminderSettings ? "loaded" : "defaults"}
            username={user.username}
            onLogout={onLogout}
            settings={reminderSettings ?? DEFAULT_REMINDER_SETTINGS}
            onSave={handleSaveSettings}
          />
        ) : mainView === "lists" ? (
          <ListsPanel
            lists={lists}
            applications={applications}
            onOpen={handleOpenList}
            onCreate={handleCreateList}
            sharedLists={sharedLists}
            onOpenShared={handleOpenShared}
          />
        ) : (
        <main className="dashboard">
          {/* On phones "+ Add" floats bottom right; on desktop it sits next to the heading */}
          <div className="section-header">
            <h2 className="section-title">Applications</h2>
            {!sharedList && (
              <button className="btn btn-primary btn-large btn-add" onClick={handleAddClick}>
                + Add
              </button>
            )}
          </div>
          {visibleApps.length > 0 ? (
            visibleApps.map((app) => (
              <ApplicationCard
                key={app.id}
                application={app}
                isSelected={selectedApp?.id === app.id}
                onSelect={handleSelectApp}
                showListName={!canListBeDeleted && !sharedList}
              />
            ))) : (
              <p className="detail-muted detail-empty">This list is empty. Press "+ Add" to create an application</p>
            )
          }
        </main>
        )}
        {/* The detail view belongs to the application screens only,
            not to My lists or Settings */}
        {mainView === "apps" && rightPanel}
      </div>
      <div className="footer-band"></div>

      {/* Share pop-up over the list page (wireframes 05f, 05f2) */}
      {mainView === "apps" && activeList && showShare && (
        <ShareBox
          list={activeList}
          onChange={handleSharingChanged}
          onClose={handleCloseShare}
          onToast={setToast}
        />
      )}

      {toast && <Toast message={toast} onClose={handleCloseToast} />}
    </div>
  );
}
