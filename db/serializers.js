exports.serializeUser = (row) => {
  if (!row) {
    return row;
  }

  const { id, ...user } = row;
  return { _id: id, ...user };
};

exports.serializeTask = (row) => {
  if (!row) {
    return row;
  }

  const {
    id,
    assigned_to,
    assigned_by,
    created_at,
    assignedToUser,
    assignedByUser,
    ...task
  } = row;

  return {
    _id: id,
    ...task,
    assignedTo: assignedToUser || assigned_to,
    assignedBy: assignedByUser || assigned_by,
    createdAt: created_at,
  };
};
