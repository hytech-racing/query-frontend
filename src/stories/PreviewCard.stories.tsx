/**
 *
 * This file defines stories for the `PreviewCard` component, showcasing its default behavior
 * and interaction with various props.
 *
 * @module PreviewCardStories
 */

import type { Meta, StoryObj } from "@storybook/react";

import PreviewCard from "../components/PreviewCard";
import { EMPTY_SELECTION } from "@/selection";

/**
 * Metadata configuration for the `PreviewCard` component.
 *
 * Specifies the component to be used in the stories and satisfies the `Meta` type.
 *
 * @type {Meta<typeof PreviewCard>}
 */
const meta = {
  component: PreviewCard,
  args: {
    selection: EMPTY_SELECTION,
    selectedRecords: [],
    onClearSelection: () => {},
    onDeleted: () => {},
  },
} satisfies Meta<typeof PreviewCard>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Story: `Default`.
 *
 * Displays the default state of the `PreviewCard` component with an empty
 * selection, so the card renders nothing.
 *
 * @type {Story}
 */
export const Default: Story = {
  args: {},
};
