@must-fail
Feature: Assertions on dialogs, side panels and drop-down menus that must fail
  Each scenario asserts something that is not true on the demo site, at its last step.

  Scenario: A dialog that does not exist
    Fails with: Expected a dialog "Settings" on the page, but there is none.
    Given I am on "/dialogs.html"
    When I open the "Settings" dialog

  Scenario: A closed dialog is not shown
    Fails with: Expected the "New planting" dialog to be shown now, but it is not shown
    Given I am on "/dialogs.html"
    Then the "New planting" dialog should be shown

  Scenario: An open dialog is not closed
    Fails with: Expected the "New planting" dialog to be closed now, but it is shown
    Given I am on "/dialogs.html"
    When I open the "New planting" dialog
    Then the "New planting" dialog should not be shown

  Scenario: A dialog without a backdrop stays open on a click outside
    Fails with: Expected the "Lock the shed?" dialog to be closed now, but it is shown
    Given I am on "/dialogs.html"
    When I open the "Lock the shed?" dialog
    And I click outside the "Lock the shed?" dialog
    Then the "Lock the shed?" dialog should not be shown

  Scenario: A dialog without a close button
    Fails with: Could not close the "Lock the shed?" dialog: it has no close button.
    Given I am on "/dialogs.html"
    When I open the "Lock the shed?" dialog
    And I close the "Lock the shed?" dialog

  Scenario: A text the dialog does not show
    Fails with: Expected the "New planting" dialog to show "Roses", but it does not.
    Given I am on "/dialogs.html"
    When I open the "New planting" dialog
    Then the "New planting" dialog should show "Roses"

  Scenario: Escape in a closed dialog
    Fails with: Could not press Escape in the "New planting" dialog: it is not shown
    Given I am on "/dialogs.html"
    When I press Escape in the "New planting" dialog

  Scenario: A click outside a closed side panel
    Fails with: Could not click outside the "Garden tools" side panel: it is not shown
    Given I am on "/side-panel.html"
    When I click outside the "Garden tools" side panel

  Scenario: A button the dialog does not have
    Fails with: Expected the "Delete" button of the "New planting" dialog to click, but there is none.
    Given I am on "/dialogs.html"
    When I open the "New planting" dialog
    And I press "Delete" in the "New planting" dialog

  Scenario: A side panel is still shown
    Fails with: Expected no side panel to be shown, but "Garden tools" is.
    Given I am on "/side-panel.html"
    When I open the "Garden tools" side panel
    Then no side panel should be shown

  Scenario: An item the menu does not have
    Fails with: Expected an item "Autumn" in the "Season" drop-down menu, but there is none.
    Given I am on "/menus.html"
    When I choose "Autumn" from the "Season" drop-down menu

  Scenario: A disabled item cannot be chosen
    Fails with: Could not choose "Winter" from the "Season" drop-down menu: the item is disabled.
    Given I am on "/menus.html"
    When I choose "Winter" from the "Season" drop-down menu

  Scenario: An item that is not active
    Fails with: Expected "Summer" to be active in the "Season" drop-down menu, but it is not active.
    Given I am on "/menus.html"
    Then "Summer" should be active in the "Season" drop-down menu

  Scenario: A closed menu is not shown
    Fails with: Expected the "Season" drop-down menu to be shown now, but it is not shown
    Given I am on "/menus.html"
    Then the "Season" drop-down menu should be shown
