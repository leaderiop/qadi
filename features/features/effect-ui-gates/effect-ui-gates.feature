@effect-ui-gates @REQ-QD-036
Feature: A gate shows only what the decision allows

  A page places a gate and says, for each way a decision can read, what to show. The
  gate is the only thing that reads the decision, so the rule it holds is the one the
  whole page holds: an allow that still carries a duty is not a plain allow, an outage
  is never shown as one, and a decision that is not in yet is neither.

  Only the arm for an allow is required. Every other arm is optional, and a case with no
  arm of its own falls back the way the table below says, or shows nothing.

  Scenario Outline: Can shows only what the decision allows
    Given a page placing "Can" with "<arms>"
    When the decision reads as "<outcome>"
    Then the gate renders "<shown>"

    Examples:
      | outcome                       | arms                  | shown           |
      | pending                       | every arm             | pending         |
      | re-checking                   | every arm             | pending         |
      | allowed                       | every arm             | allowed         |
      | allowed                       | the allowed arm alone | allowed         |
      | allowed with an advisory duty | every arm             | allowed         |
      | allowed with a binding duty   | every arm             | obligated       |
      | allowed with a binding duty   | no obligated arm      | denied(Allowed) |
      | allowed with a binding duty   | the allowed arm alone | nothing         |
      | denied                        | every arm             | denied(Denied)  |
      | denied                        | the allowed arm alone | nothing         |
      | failed                        | every arm             | failed          |
      | failed                        | no failed arm         | denied(Failed)  |
      | failed                        | the allowed arm alone | nothing         |
      | pending                       | the allowed arm alone | nothing         |

  Scenario Outline: Cannot shows nothing for any allow
    Given a page placing "Cannot" with "<arms>"
    When the decision reads as "<outcome>"
    Then the gate renders "<shown>"

    Examples:
      | outcome                       | arms                 | shown          |
      | allowed                       | every arm            | nothing        |
      | allowed with an advisory duty | every arm            | nothing        |
      | allowed with a binding duty   | every arm            | nothing        |
      | denied                        | every arm            | denied(Denied) |
      | pending                       | every arm            | pending        |
      | re-checking                   | every arm            | pending        |
      | failed                        | every arm            | failed         |
      | failed                        | the denied arm alone | denied(Failed) |
      | pending                       | the denied arm alone | nothing        |
