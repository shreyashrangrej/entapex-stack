import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTRPC } from "@/lib/trpc";

/** The sample feature's data, from the todos router in packages/api. */
export function useTodos(enabled: boolean) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const list = useQuery({ ...trpc.todos.list.queryOptions(), enabled });
  const refresh = () => queryClient.invalidateQueries({ queryKey: trpc.todos.list.queryKey() });
  const create = useMutation(trpc.todos.create.mutationOptions({ onSuccess: refresh }));
  const setDone = useMutation(trpc.todos.setDone.mutationOptions({ onSuccess: refresh }));
  const remove = useMutation(trpc.todos.remove.mutationOptions({ onSuccess: refresh }));

  return {
    items: list.data,
    isLoading: list.isLoading,
    isFetching: list.isFetching,
    refetch: () => list.refetch(),
    add: async (title: string) => {
      await create.mutateAsync({ title });
    },
    isAdding: create.isPending,
    setDone: (id: string, done: boolean) => setDone.mutate({ id, done }),
    remove: (id: string) => remove.mutate({ id }),
  };
}
