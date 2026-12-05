@dialogs
Feature: Dialogs
  A daisyUI dialog is a <dialog> opened with showModal(): Escape closes it, a button of its form method="dialog"
  closes it, and a click on its backdrop closes it when it has a backdrop form. It fades in and out.

  Background:
    Given I am on "/dialogs.html"

  @critical
  Scenario: A dialog opens with its button and closes with its close button
    When I open the "New planting" dialog
    Then the "New planting" dialog should be shown
    And the "New planting" dialog should show "Tulips in the north bed"
    When I close the "New planting" dialog
    Then the "New planting" dialog should not be shown
    And no dialog should be shown

  Scenario: A dialog opened by another step is waited for
    When I press "Plan a planting"
    Then the "New planting" dialog should be shown
    When I press "Save planting" in the "New planting" dialog
    Then the "New planting" dialog should not be shown

  Scenario: Escape and a click on the backdrop close a dialog
    When I open the "New planting" dialog with the "Plan a planting" button
    And I press Escape in the "New planting" dialog
    Then the "New planting" dialog should not be shown
    When I open the "New planting" dialog
    And I click outside the "New planting" dialog
    Then the "New planting" dialog should not be shown

  Scenario: A dialog without a backdrop stays on a click outside and closes with its buttons
    When I open the "Lock the shed?" dialog
    And I click outside the "Lock the shed?" dialog
    Then the "Lock the shed?" dialog should be shown
    And the "Lock the shed?" dialog should show "The shed stays open"
    When I press "Leave it open" in the "Lock the shed?" dialog
    Then the "Lock the shed?" dialog should not be shown
