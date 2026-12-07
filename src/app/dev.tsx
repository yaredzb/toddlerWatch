import { router } from 'expo-router';
import { Icon, ListGroup, ListRow, Screen, Text, useTheme } from '../design';
import { useScenario } from '../features/dev/useScenario';
import { scenarios } from '../mocks/scenarios';

export default function DevScenariosScreen() {
  const theme = useTheme();
  const current = useScenario((s) => s.current);
  const select = useScenario((s) => s.select);

  return (
    <Screen>
      <Text variant="callout" color="muted">
        Switch the simulated robot and backend between situations. Only available in development builds.
      </Text>
      <ListGroup>
        {scenarios.map((scenario, i) => (
          <ListRow
            key={scenario.id}
            title={scenario.name}
            subtitle={scenario.description}
            showChevron={false}
            isLast={i === scenarios.length - 1}
            trailing={
              <Icon
                name={current === scenario.id ? 'radiobox-marked' : 'radiobox-blank'}
                size={22}
                color={current === scenario.id ? theme.color.accent : theme.color.borderStrong}
              />
            }
            onPress={() => {
              select(scenario.id);
              router.back();
            }}
          />
        ))}
      </ListGroup>
    </Screen>
  );
}
